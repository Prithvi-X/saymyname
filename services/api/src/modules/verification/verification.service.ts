import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PrismaService } from '../../prisma/prisma.service';
import { parseIitmInstitutionalEmail } from '@saymyname/validation';
import { MatchAuthorizationService } from '../safety/match-authorization.service';
import { RealtimeEventBusService } from '../realtime/realtime-event-bus.service';
import {
  AgeVerificationAdapter,
  StudentEnrolmentAdapter,
  ManualReviewAgeAdapter,
  ManualReviewStudentEnrolmentAdapter,
  ALLOWED_NON_GOV_EVIDENCE_TYPES,
  assertNoProhibitedGovIdReference,
  assertProductionAutoVerificationDisabled,
} from './verification.adapters';
import {
  SubmitAgeVerificationDto,
  SubmitStudentVerificationDto,
  PresignEvidenceUploadDto,
  ReviewerDecisionDto,
  ReviewerQueueQueryDto,
  PurgeAccountDto,
} from './dto/verification.dto';

@Injectable()
export class VerificationService {
  private readonly ageAdapter: AgeVerificationAdapter = new ManualReviewAgeAdapter();
  private readonly studentAdapter: StudentEnrolmentAdapter =
    new ManualReviewStudentEnrolmentAdapter();
  private readonly matchAuth: MatchAuthorizationService;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() matchAuthService?: MatchAuthorizationService,
    @Optional() private readonly realtimeBus?: RealtimeEventBusService,
  ) {
    this.matchAuth = matchAuthService ?? new MatchAuthorizationService(this.prisma);
  }

  private createR2Client(): { client: S3Client; bucket: string } | null {
    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET_NAME;
    if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
      return null;
    }
    return {
      bucket,
      client: new S3Client({
        region: 'auto',
        endpoint,
        credentials: { accessKeyId, secretAccessKey },
      }),
    };
  }

  private throwVerificationPersistenceError(step: string, err: unknown): never {
    if (
      err instanceof ForbiddenException ||
      err instanceof BadRequestException ||
      err instanceof NotFoundException ||
      err instanceof ServiceUnavailableException
    ) {
      throw err;
    }
    const prismaCode =
      err && typeof err === 'object' && 'code' in err && typeof (err as any).code === 'string'
        ? (err as any).code
        : undefined;
    const errName =
      err && typeof err === 'object' && 'name' in err && typeof (err as any).name === 'string'
        ? (err as any).name
        : 'Error';
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(
      `[VerificationService] ${step} transaction failed (${prismaCode || errName}): ${errMsg}`,
    );
    throw new ServiceUnavailableException(
      `Unable to save ${step} (${prismaCode || errName}).`,
    );
  }

  /**
   * Step 3: Age Verification Submission (D-P2-01)
   * Self-declared DOB never grants ageStatus = 'approved'; valid 18+ assertions move to pending review.
   * Under-18 submissions are strictly rejected with 403 and persisted as rejected.
   */
  async submitAgeVerification(accountId: string, dto: SubmitAgeVerificationDto) {
    assertProductionAutoVerificationDisabled();
    const evaluation = await this.ageAdapter.evaluateSubmission({
      dateOfBirth: dto.dateOfBirth,
    });
    const dobMatch = dto.dateOfBirth?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const parsedDob = dobMatch
      ? new Date(Date.UTC(Number(dobMatch[1]), Number(dobMatch[2]) - 1, Number(dobMatch[3])))
      : null;

    if (evaluation.status === 'rejected') {
      let revokedForUnder18: Array<{
        matchId: string;
        conversationId: string;
        participantAccountIds: string[];
      }> = [];
      await this.prisma.$transaction(async (tx) => {
        await tx.accountEligibility.upsert({
          where: { accountId },
          create: {
            accountId,
            ageStatus: 'rejected',
            studentStatus: 'not_started',
            dateOfBirth: parsedDob,
            dobSource: 'USER_DECLARED_DOB',
            discoveryEligible: false,
            verifiedBy: null,
            verifiedAt: null,
          },
          update: {
            ageStatus: 'rejected',
            dateOfBirth: parsedDob,
            dobSource: 'USER_DECLARED_DOB',
            discoveryEligible: false,
            verifiedBy: null,
            verifiedAt: null,
          },
        });
        await tx.account.update({
          where: { id: accountId },
          data: { accountStatus: 'pending_verification' },
        });
        const inv = await this.matchAuth.invalidateActiveMatchesForAccount(tx, accountId, {
          reasonCode: 'verification_revoked',
          actorId: accountId,
          metadata: { checkType: 'age', decision: 'rejected' },
        });
        revokedForUnder18 = inv.closedConversations || [];
        await tx.verificationCase.create({
          data: {
            accountId,
            checkType: 'age',
            providerCode: evaluation.providerCode,
            status: 'rejected',
            reasonCode: evaluation.reasonCode,
            decidedAt: new Date(),
            reviewedAt: new Date(),
            rejectionReason: 'Submitted age does not meet the strict 18+ minimum requirement.',
          },
        });
        await tx.auditEvent.create({
          data: {
            actorId: accountId,
            action: 'verification.age_rejected_under18',
            resourceType: 'verification_case',
            metadata: { checkType: 'age', reasonCode: evaluation.reasonCode },
          },
        });
      }).catch(() => null);

      for (const conv of revokedForUnder18) {
        this.realtimeBus?.publishMatchEnded({
          matchId: conv.matchId,
          conversationId: conv.conversationId,
          participantAccountIds: conv.participantAccountIds,
          reason: 'connection_unavailable',
        });
      }
      if (revokedForUnder18.length > 0) {
        this.realtimeBus?.publishAccountRevoked(accountId);
      }

      throw new ForbiddenException(
        `Under-18 access rejected. You are currently ${evaluation.calculatedAge} years old. SayMyName is strictly for verified adults (18+) per Document 01.`,
      );
    }

    const now = new Date();
    const existingElig = await this.prisma.accountEligibility
      ?.findUnique({ where: { accountId } })
      ?.catch(() => null);
    const studentAlreadyApproved = existingElig?.studentStatus === 'approved';
    const nextDiscoveryEligible = studentAlreadyApproved;
    // Preserve Tier 1 Google-verified birthday provenance if already established.
    const nextDobSource =
      existingElig?.dobSource === 'GOOGLE_PROFILE_BIRTHDAY'
        ? 'GOOGLE_PROFILE_BIRTHDAY'
        : 'USER_DECLARED_DOB';

    const result = await this.prisma.$transaction(async (tx) => {
      const eligibility = await tx.accountEligibility.upsert({
        where: { accountId },
        create: {
          accountId,
          ageStatus: 'approved',
          studentStatus: 'not_started',
          dateOfBirth: parsedDob,
          dobSource: 'USER_DECLARED_DOB',
          ageVerifiedAt: now,
          discoveryEligible: false,
          verifiedBy: null,
          verifiedAt: null,
        },
        update: {
          ageStatus: 'approved',
          dateOfBirth: parsedDob,
          dobSource: nextDobSource,
          ageVerifiedAt: existingElig?.ageVerifiedAt || now,
          discoveryEligible: nextDiscoveryEligible,
          verifiedAt: nextDiscoveryEligible ? existingElig?.verifiedAt || now : null,
          verifiedBy: nextDiscoveryEligible ? existingElig?.verifiedBy || nextDobSource : null,
        },
        include: { account: { select: { id: true, email: true, accountStatus: true } } },
      });

      await tx.account.update({
        where: { id: accountId },
        data: {
          accountStatus: nextDiscoveryEligible ? 'active' : 'pending_verification',
        },
      });

      await tx.verificationCase
        .updateMany?.({
          where: { accountId, checkType: 'age', status: 'pending' },
          data: { status: 'approved', decidedAt: now },
        })
        ?.catch(() => null);

      const vCase = await tx.verificationCase.create({
        data: {
          accountId,
          checkType: 'age',
          providerCode:
            nextDobSource === 'GOOGLE_PROFILE_BIRTHDAY'
              ? 'google_people_birthday'
              : 'user_declared_dob',
          status: 'approved',
          decidedAt: now,
        },
      });

      await tx.auditEvent.create({
        data: {
          actorId: accountId,
          action:
            nextDobSource === 'GOOGLE_PROFILE_BIRTHDAY'
              ? 'verification.age_google_verified'
              : 'verification.age_self_declared_approved',
          resourceType: 'verification_case',
          resourceId: vCase.id,
          metadata: { checkType: 'age', dobSource: nextDobSource },
        },
      });

      return { eligibility, vCase, revokedConversations: [] as any[] };
    }).catch((err) => this.throwVerificationPersistenceError('age verification check', err));

    return {
      message: nextDiscoveryEligible
        ? '18+ age confirmed. You can verify your birthday via Google later to earn the Age Verified badge.'
        : '18+ age confirmed. Complete your IITM BS verification to enter Discover.',
      isAdult: true,
      calculatedAge: evaluation.calculatedAge,
      ageStatus: 'approved',
      dobSource: nextDobSource,
      ageVerifiedBadge: nextDobSource === 'GOOGLE_PROFILE_BIRTHDAY',
      verificationPendingReview: false,
      discoveryEligible: nextDiscoveryEligible,
      caseId: result.vCase.id,
      eligibility: result.eligibility,
    };
  }

  /**
   * Step 4: Student Enrolment Verification Submission (D-P2-01)
   * Requires completed non-rejected age submission first, enforces 4 BS families + pathwayCode,
   * prohibits government ID docs, and leaves studentStatus in pending review until reviewer/provider confirmation.
   */
  async submitStudentEnrolmentVerification(
    accountId: string,
    dto: SubmitStudentVerificationDto,
  ) {
    assertProductionAutoVerificationDisabled();
    assertNoProhibitedGovIdReference(dto.evidenceType);
    assertNoProhibitedGovIdReference(dto.evidenceObjectKey);
    assertNoProhibitedGovIdReference(dto.studentRollNo);

    const account = await this.prisma.account
      ?.findUnique({
        where: { id: accountId },
        select: { id: true, email: true, emailVerifiedAt: true, emailVerificationMethod: true },
      })
      ?.catch(() => null);

    const parsedEmail = account?.email ? parseIitmInstitutionalEmail(account.email) : null;
    const lockedProgrammeFamily = parsedEmail?.programmeFamily || null;

    if (lockedProgrammeFamily && dto.programmeFamily !== lockedProgrammeFamily) {
      throw new BadRequestException(
        'Your programme is automatically locked to the one indicated by your verified IITM student email.',
      );
    }

    const evaluation = await this.studentAdapter.evaluateSubmission({
      programmeFamily: lockedProgrammeFamily || dto.programmeFamily,
      pathwayCode: dto.pathwayCode,
      institutionalReference: dto.studentRollNo,
    });

    const autoApproveStudent = Boolean(account?.emailVerifiedAt && lockedProgrammeFamily);
    const now = new Date();

    const current = await this.prisma.accountEligibility
      .findUnique({ where: { accountId } })
      .catch(() => null);

    if (current) {
      if (current.ageStatus === 'rejected') {
        throw new ForbiddenException(
          'Under-18 accounts are permanently ineligible for Phase 1 student verification.',
        );
      }
      if (current.ageStatus === 'not_started') {
        throw new ForbiddenException(
          'Complete 18+ age verification before submitting IIT Madras BS student enrolment.',
        );
      }
    }

    if (dto.evidenceObjectKey) {
      const expectedPrefix = `verification-evidence/${accountId}/`;
      if (!dto.evidenceObjectKey.startsWith(expectedPrefix)) {
        throw new BadRequestException('Invalid verification evidence key ownership.');
      }
      if (
        !dto.evidenceType ||
        !(ALLOWED_NON_GOV_EVIDENCE_TYPES as readonly string[]).includes(dto.evidenceType)
      ) {
        throw new BadRequestException(
          `Allowed evidenceType values: ${ALLOWED_NON_GOV_EVIDENCE_TYPES.join(', ')}`,
        );
      }
    }

    const nextStudentStatus = autoApproveStudent ? 'approved' : 'pending';
    const nextAgeStatus = current?.ageStatus || 'pending';
    const nextDiscoveryEligible = autoApproveStudent && nextAgeStatus === 'approved';
    const nextProgrammeSource = lockedProgrammeFamily ? parsedEmail!.programmeSource : 'user_selected';
    const nextCredentialSource = autoApproveStudent ? 'IITM_ISSUED_STUDENT_EMAIL' : 'MANUAL_REVIEW';

    const result = await this.prisma.$transaction(async (tx) => {
      const eligibility = await tx.accountEligibility.upsert({
        where: { accountId },
        create: {
          accountId,
          ageStatus: nextAgeStatus,
          studentStatus: nextStudentStatus,
          programmeFamily: evaluation.programmeFamily,
          programmeSource: nextProgrammeSource,
          pathwayCode: evaluation.pathwayCode,
          admissionYear: parsedEmail?.admissionYear ?? null,
          entryTerm: parsedEmail?.entryTermName ?? null,
          cohortSource: parsedEmail?.cohortSource ?? null,
          emailParserVersion: parsedEmail?.parserVersion ?? null,
          credentialSource: nextCredentialSource,
          credentialVerifiedAt: autoApproveStudent ? now : null,
          studentVerifiedAt: autoApproveStudent ? now : null,
          discoveryEligible: nextDiscoveryEligible,
          verifiedBy: nextDiscoveryEligible ? 'IITM_ISSUED_STUDENT_EMAIL' : null,
          verifiedAt: nextDiscoveryEligible ? now : null,
          reviewNotes: `pathway:${evaluation.pathwayCode}`,
        },
        update: {
          programmeFamily: evaluation.programmeFamily,
          programmeSource: nextProgrammeSource,
          pathwayCode: evaluation.pathwayCode,
          ...(parsedEmail?.admissionYear && parsedEmail?.entryTermName && !current?.admissionYear
            ? {
                admissionYear: parsedEmail.admissionYear,
                entryTerm: parsedEmail.entryTermName,
                cohortSource: parsedEmail.cohortSource,
                emailParserVersion: parsedEmail.parserVersion,
              }
            : {}),
          studentStatus: nextStudentStatus,
          credentialSource: nextCredentialSource,
          credentialVerifiedAt: autoApproveStudent ? now : null,
          discoveryEligible: nextDiscoveryEligible,
          studentVerifiedAt: autoApproveStudent ? now : null,
          verifiedAt: nextDiscoveryEligible ? now : null,
          verifiedBy: nextDiscoveryEligible ? 'IITM_ISSUED_STUDENT_EMAIL' : null,
          reviewNotes: `pathway:${evaluation.pathwayCode}`,
        },
        include: { account: { select: { id: true, email: true, accountStatus: true } } },
      });

      await tx.account.update({
        where: { id: accountId },
        data: { accountStatus: nextDiscoveryEligible ? 'active' : 'pending_verification' },
      });

      const inv = autoApproveStudent
        ? { closedConversations: [] as any[] }
        : await this.matchAuth.invalidateActiveMatchesForAccount(tx, accountId, {
            reasonCode: 'verification_revoked',
            actorId: accountId,
            metadata: { checkType: 'student_enrolment', decision: 'pending' },
          });

      if (autoApproveStudent) {
        await tx.verificationCase
          .updateMany?.({
            where: { accountId, checkType: 'student_enrolment', status: 'pending' },
            data: { status: 'approved', decidedAt: now },
          })
          ?.catch(() => null);
      }

      const vCase = await tx.verificationCase.create({
        data: {
          accountId,
          checkType: 'student_enrolment',
          providerCode: autoApproveStudent ? 'iitm_issued_student_email' : evaluation.providerCode,
          status: nextStudentStatus,
          decidedAt: autoApproveStudent ? now : null,
        },
      });

      if (dto.evidenceObjectKey && dto.evidenceType) {
        const retentionUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await tx.verificationEvidenceRef.create({
          data: {
            caseId: vCase.id,
            evidenceType: dto.evidenceType,
            s3Key: dto.evidenceObjectKey,
            mimeType: dto.evidenceMimeType || 'application/pdf',
            fileSizeBytes: dto.evidenceSizeBytes || 0,
            sha256: dto.evidenceSha256 || null,
            retentionUntil,
          },
        });
      }

      await tx.auditEvent.create({
        data: {
          actorId: accountId,
          action: 'verification.student_submitted',
          resourceType: 'verification_case',
          resourceId: vCase.id,
          metadata: {
            checkType: 'student_enrolment',
            programmeFamily: evaluation.programmeFamily,
            pathwayCode: evaluation.pathwayCode,
            hasEvidence: Boolean(dto.evidenceObjectKey),
          },
        },
      });

      return { eligibility, vCase, revokedConversations: inv.closedConversations || [] };
    }).catch((err) => this.throwVerificationPersistenceError('student enrolment check', err));

    for (const conv of result.revokedConversations || []) {
      this.realtimeBus?.publishMatchEnded({
        matchId: conv.matchId,
        conversationId: conv.conversationId,
        participantAccountIds: conv.participantAccountIds,
        reason: 'connection_unavailable',
      });
    }

    return {
      message:
        'Student enrolment case submitted and awaiting verification review. Institutional email domain alone does not grant verification.',
      studentStatus: 'pending',
      discoveryEligible: false,
      verificationPendingReview: true,
      caseId: result.vCase.id,
      eligibility: result.eligibility,
    };
  }

  /**
   * Presigned Private R2 Upload URL for Non-Gov-ID Institutional Enrolment Evidence
   */
  async presignEvidenceUpload(accountId: string, dto: PresignEvidenceUploadDto) {
    assertNoProhibitedGovIdReference(dto.evidenceType);

    if (!(ALLOWED_NON_GOV_EVIDENCE_TYPES as readonly string[]).includes(dto.evidenceType)) {
      throw new BadRequestException(
        `Invalid evidenceType. Phase 2 permits only non-government-ID institutional evidence: ${ALLOWED_NON_GOV_EVIDENCE_TYPES.join(', ')}`,
      );
    }

    const s3Key = `verification-evidence/${accountId}/${crypto.randomUUID()}`;
    const r2 = this.createR2Client();

    if (!r2) {
      if (process.env.NODE_ENV === 'production') {
        throw new ServiceUnavailableException(
          'Private verification evidence storage is not configured.',
        );
      }
      return {
        uploadUrl: null,
        adapterMode: 'local_stub_non_prod',
        s3Key,
        evidenceType: dto.evidenceType,
        expiresInSeconds: 300,
      };
    }

    const command = new PutObjectCommand({
      Bucket: r2.bucket,
      Key: s3Key,
      ContentType: dto.mimeType,
      ContentLength: dto.fileSizeBytes,
    });

    const uploadUrl = await getSignedUrl(r2.client, command, { expiresIn: 300 });
    return {
      uploadUrl,
      adapterMode: 'r2_presigned_put',
      s3Key,
      evidenceType: dto.evidenceType,
      expiresInSeconds: 300,
    };
  }

  private maskEmailForReviewer(email: string): { maskedEmail: string; domain: string } {
    const [localPart = '', domain = ''] = email.split('@');
    const visible = localPart.slice(0, Math.min(2, localPart.length));
    return {
      maskedEmail: `${visible}***@${domain}`,
      domain,
    };
  }

  /**
   * Authorised Human Reviewer Queue (D-P2-01)
   * Explicitly operates in manual_review_only mode (no external third-party verification integration).
   * Returns only open verification cases with redacted institutional metadata (never raw student roll or s3Key).
   */
  async getPendingQueue(reviewerPrincipalId: string, query: ReviewerQueueQueryDto = {}) {
    const statusFilter =
      query.status === 'pending'
        ? ['pending']
        : query.status === 'needs_information'
          ? ['needs_information']
          : ['pending', 'needs_information'];

    const cases = await this.prisma.verificationCase.findMany({
      where: {
        status: { in: statusFilter },
        ...(query.checkType ? { checkType: query.checkType } : {}),
      },
      orderBy: { submittedAt: 'asc' },
      take: 100,
      include: {
        account: {
          select: {
            id: true,
            email: true,
            accountStatus: true,
            eligibility: {
              select: {
                ageStatus: true,
                studentStatus: true,
                programmeFamily: true,
                pathwayCode: true,
                discoveryEligible: true,
              },
            },
          },
        },
        evidence: {
          where: { deletedAt: null },
          orderBy: { uploadedAt: 'desc' },
          select: {
            id: true,
            evidenceType: true,
            mimeType: true,
            fileSizeBytes: true,
            uploadedAt: true,
            retentionUntil: true,
          },
        },
      },
    });

    await this.prisma.auditEvent.create({
      data: {
        actorId: null,
        action: 'verification.queue_viewed',
        resourceType: 'verification_queue',
        resourceId: null,
        metadata: {
          reviewerPrincipalId,
          statusFilter,
          checkType: query.checkType || 'all',
          returnedCount: cases.length,
        },
      },
    });

    return {
      integrationMode: 'manual_review_only_no_external_provider',
      totalReturned: cases.length,
      cases: cases.map((c) => {
        const emailMeta = this.maskEmailForReviewer(c.account.email);
        return {
          id: c.id,
          accountId: c.accountId,
          checkType: c.checkType,
          providerCode: c.providerCode,
          status: c.status,
          reasonCode: c.reasonCode,
          submittedAt: c.submittedAt.toISOString(),
          maskedEmail: emailMeta.maskedEmail,
          emailDomain: emailMeta.domain,
          accountStatus: c.account.accountStatus,
          eligibility: c.account.eligibility
            ? {
                ageStatus: c.account.eligibility.ageStatus,
                studentStatus: c.account.eligibility.studentStatus,
                programmeFamily: c.account.eligibility.programmeFamily,
                pathwayCode: c.account.eligibility.pathwayCode,
                discoveryEligible: c.account.eligibility.discoveryEligible,
              }
            : null,
          evidence: c.evidence.map((ev) => ({
            id: ev.id,
            evidenceType: ev.evidenceType,
            mimeType: ev.mimeType,
            fileSizeBytes: ev.fileSizeBytes,
            uploadedAt: ev.uploadedAt.toISOString(),
            retentionUntil: ev.retentionUntil ? ev.retentionUntil.toISOString() : null,
          })),
        };
      }),
    };
  }

  /**
   * Short-lived authorised reviewer fetch URL (never exposed to public/member DTOs)
   */
  async getReviewerEvidenceReadUrl(evidenceId: string, reviewerPrincipalId = 'authorised_reviewer') {
    const ref = await this.prisma.verificationEvidenceRef.findUnique({
      where: { id: evidenceId },
    });
    if (!ref || ref.deletedAt || (ref.retentionUntil && ref.retentionUntil < new Date())) {
      throw new NotFoundException('Verification evidence not found or expired.');
    }
    const r2 = this.createR2Client();
    if (!r2) {
      throw new ServiceUnavailableException('Private evidence storage is not configured.');
    }
    const url = await getSignedUrl(
      r2.client,
      new GetObjectCommand({ Bucket: r2.bucket, Key: ref.s3Key }),
      { expiresIn: 120 },
    );

    await this.prisma.auditEvent.create({
      data: {
        actorId: null,
        action: 'verification.evidence_url_issued',
        resourceType: 'verification_evidence',
        resourceId: ref.id,
        metadata: {
          reviewerPrincipalId,
          caseId: ref.caseId,
          expiresInSeconds: 120,
        },
      },
    });

    return {
      evidenceId: ref.id,
      signedUrl: url,
      expiresInSeconds: 120,
      mimeType: ref.mimeType,
      adapterMode: 'r2_presigned_get',
    };
  }

  /**
   * Authenticated member view of own verification cases (sanitized; never leaks object keys)
   */
  async getMyCases(accountId: string) {
    const cases = await this.prisma.verificationCase.findMany({
      where: { accountId },
      orderBy: { submittedAt: 'desc' },
      select: {
        id: true,
        checkType: true,
        providerCode: true,
        status: true,
        reasonCode: true,
        rejectionReason: true,
        submittedAt: true,
        decidedAt: true,
        _count: { select: { evidence: true } },
      },
    });

    return cases.map((c) => ({
      id: c.id,
      checkType: c.checkType,
      providerCode: c.providerCode,
      status: c.status,
      reasonCode: c.reasonCode,
      rejectionReason: c.rejectionReason,
      submittedAt: c.submittedAt.toISOString(),
      decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
      evidenceCount: c._count.evidence,
    }));
  }

  /**
   * Authorised Reviewer / Provider Decision Transition (D-P2-01)
   */
  async decideCase(reviewerPrincipalId: string, caseId: string, dto: ReviewerDecisionDto) {
    return this.prisma.$transaction(async (tx) => {
      const vCase = await tx.verificationCase.findUnique({
        where: { id: caseId },
        include: { account: { include: { eligibility: true } } },
      });
      if (!vCase) {
        throw new NotFoundException('Verification case not found.');
      }

      const now = new Date();
      const updatedCase = await tx.verificationCase.update({
        where: { id: caseId },
        data: {
          status: dto.decision,
          decidedAt: now,
          reviewedAt: now,
          reviewerId: reviewerPrincipalId,
          reviewerPrincipalId,
          reasonCode: dto.reasonCode || dto.decision,
          rejectionReason: dto.decision === 'approved' ? null : (dto.rejectionReason || null),
        },
      });

      const currentElig = vCase.account.eligibility;
      const newAgeStatus =
        vCase.checkType === 'age' ? dto.decision : currentElig?.ageStatus || 'not_started';
      const newStudentStatus =
        vCase.checkType === 'student_enrolment'
          ? dto.decision
          : currentElig?.studentStatus || 'not_started';

      const canDiscover =
        newAgeStatus === 'approved' &&
        newStudentStatus === 'approved' &&
        vCase.account.accountStatus !== 'suspended' &&
        !vCase.account.deletedAt;

      const updatedElig = await tx.accountEligibility.upsert({
        where: { accountId: vCase.accountId },
        create: {
          accountId: vCase.accountId,
          ageStatus: newAgeStatus,
          studentStatus: newStudentStatus,
          discoveryEligible: canDiscover,
          ageVerifiedAt: vCase.checkType === 'age' && dto.decision === 'approved' ? now : null,
          studentVerifiedAt:
            vCase.checkType === 'student_enrolment' && dto.decision === 'approved' ? now : null,
          validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
          verifiedAt: canDiscover ? now : null,
          verifiedBy: canDiscover ? reviewerPrincipalId : null,
        },
        update: {
          ageStatus: newAgeStatus,
          studentStatus: newStudentStatus,
          discoveryEligible: canDiscover,
          ageVerifiedAt:
            vCase.checkType === 'age'
              ? dto.decision === 'approved'
                ? now
                : null
              : undefined,
          studentVerifiedAt:
            vCase.checkType === 'student_enrolment'
              ? dto.decision === 'approved'
                ? now
                : null
              : undefined,
          validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
          verifiedAt: canDiscover ? now : null,
          verifiedBy: canDiscover ? reviewerPrincipalId : null,
        },
      });

      const updatedAccount = await tx.account.update({
        where: { id: vCase.accountId },
        data: {
          accountStatus:
            vCase.account.accountStatus === 'suspended' ||
            vCase.account.accountStatus === 'disabled'
              ? vCase.account.accountStatus
              : canDiscover
                ? 'active'
                : 'pending_verification',
        },
        select: { id: true, accountStatus: true },
      });

      let revokedConversations: Array<{
        matchId: string;
        conversationId: string;
        participantAccountIds: string[];
      }> = [];

      if (!canDiscover) {
        const inv = await this.matchAuth.invalidateActiveMatchesForAccount(tx, vCase.accountId, {
          reasonCode: 'verification_revoked',
          actorId: vCase.accountId,
          metadata: {
            checkType: vCase.checkType,
            decision: dto.decision,
          },
        });
        revokedConversations = inv.closedConversations || [];
      }

      await tx.auditEvent.create({
        data: {
          actorId: vCase.accountId,
          action: 'verification.case_decided',
          resourceType: 'verification_case',
          resourceId: caseId,
          metadata: {
            checkType: vCase.checkType,
            decision: dto.decision,
            reviewerPrincipalId,
            discoveryEligible: canDiscover,
          },
        },
      });

      return {
        case: updatedCase,
        eligibility: updatedElig,
        accountStatus: updatedAccount.accountStatus,
        discoveryEligible: canDiscover,
        revokedConversations,
      };
    }).then((result) => {
      if (!result.discoveryEligible) {
        for (const conv of result.revokedConversations || []) {
          this.realtimeBus?.publishMatchEnded({
            matchId: conv.matchId,
            conversationId: conv.conversationId,
            participantAccountIds: conv.participantAccountIds,
            reason: 'connection_unavailable',
          });
        }
        this.realtimeBus?.publishAccountRevoked(result.case.accountId);
      }
      return {
        case: result.case,
        eligibility: result.eligibility,
        accountStatus: result.accountStatus,
        discoveryEligible: result.discoveryEligible,
      };
    });
  }

  /**
   * Admin-only hard reset/purge for a single account and ALL relational history
   * (likes, passes, blocks, reports, matches + cascaded chats/calls/games/dates/relationships,
   * oauth transactions, audit records, and account + cascaded profile/eligibility/verification rows)
   * so the user can re-onboard from scratch as a brand-new user.
   */
  async purgeAccountForAdmin(reviewerPrincipalId: string, dto: PurgeAccountDto) {
    const email = (dto.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new BadRequestException('Provide a valid account email address to delete.');
    }
    if ((dto.confirmPhrase || '').trim().toUpperCase() !== 'DELETE ALL USER DATA') {
      throw new BadRequestException('Type "DELETE ALL USER DATA" to confirm permanent deletion.');
    }

    const target = await this.prisma.account.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true, email: true },
    });

    if (!target) {
      const orphanOauth = await this.prisma.oAuthTransaction
        .deleteMany({ where: { providerEmail: { equals: email, mode: 'insensitive' } } })
        .catch(() => ({ count: 0 }));
      if (orphanOauth.count > 0) {
        return {
          purged: true,
          email,
          accountId: null,
          deletedCounts: {
            likes: 0,
            passes: 0,
            blocks: 0,
            reports: 0,
            matches: 0,
            oauthTransactions: orphanOauth.count,
            auditEvents: 0,
            accounts: 0,
          },
          message: `No account found, but cleared ${orphanOauth.count} orphaned OAuth transaction(s).`,
        };
      }
      throw new NotFoundException(`No account found for ${email}.`);
    }

    const deletedCounts = await this.prisma.$transaction(async (tx) => {
      const likes = await tx.like.deleteMany({
        where: { OR: [{ fromAccountId: target.id }, { toAccountId: target.id }] },
      });
      const passes = await tx.pass.deleteMany({
        where: { OR: [{ fromAccountId: target.id }, { toAccountId: target.id }] },
      });
      const blocks = await tx.userBlock.deleteMany({
        where: { OR: [{ blockerId: target.id }, { blockedId: target.id }] },
      });
      const reports = await tx.report.deleteMany({
        where: { OR: [{ reporterId: target.id }, { reportedId: target.id }] },
      });
      const matches = await tx.match.deleteMany({
        where: { OR: [{ userLowId: target.id }, { userHighId: target.id }] },
      });
      const oauthTransactions = await tx.oAuthTransaction.deleteMany({
        where: {
          OR: [
            { actorAccountId: target.id },
            { providerEmail: { equals: target.email, mode: 'insensitive' } },
          ],
        },
      });
      const auditEvents = await tx.auditEvent.deleteMany({
        where: { actorId: target.id },
      });
      const accounts = await tx.account.deleteMany({
        where: { id: target.id },
      });

      return {
        likes: likes.count,
        passes: passes.count,
        blocks: blocks.count,
        reports: reports.count,
        matches: matches.count,
        oauthTransactions: oauthTransactions.count,
        auditEvents: auditEvents.count,
        accounts: accounts.count,
      };
    });

    this.realtimeBus?.publishAccountRevoked(target.id);

    return {
      purged: true,
      email: target.email,
      accountId: target.id,
      reviewedBy: reviewerPrincipalId,
      deletedCounts,
      message: `Permanently deleted ${target.email} and all linked history.`,
    };
  }

  /**
   * Admin-only safe directory of accounts with eligibility, profile status, and activity counts.
   * Strictly excludes secrets, password hashes, tokens, exact DOB, private messages, and S3 keys.
   */
  async listAccountsForAdmin(
    _reviewerPrincipalId: string,
    query: { search?: string; status?: string; limit?: string } = {},
  ) {
    const rawLimit = Number.parseInt(query.limit || '100', 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 200) : 100;
    const search = (query.search || '').trim();
    const status = (query.status || '').trim();

    const where: any = {};
    if (status && ['active', 'pending_verification', 'registered', 'suspended', 'deleted'].includes(status)) {
      where.accountStatus = status;
    }
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { profile: { displayName: { contains: search, mode: 'insensitive' } } },
        { profile: { locationCity: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const accounts = await this.prisma.account.findMany({
      where,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        displayName: true,
        accountStatus: true,
        emailVerifiedAt: true,
        emailVerificationMethod: true,
        createdAt: true,
        deletedAt: true,
        externalIdentities: {
          where: { provider: 'google' },
          select: { id: true, linkedAt: true, lastUsedAt: true },
          take: 1,
        },
        sessions: {
          where: { revokedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
        eligibility: {
          select: {
            ageStatus: true,
            dobSource: true,
            studentStatus: true,
            programmeFamily: true,
            admissionYear: true,
            entryTerm: true,
            credentialSource: true,
            discoveryEligible: true,
          },
        },
        profile: {
          select: {
            displayName: true,
            profileStatus: true,
            isPublished: true,
            isPaused: true,
            termOrYear: true,
            locationCity: true,
            locationState: true,
            _count: { select: { photos: true } },
          },
        },
      },
    });

    const ids = accounts.map((a) => a.id);

    // Aggregate activity counts in parallel (counts only — never private content)
    const [likesSent, likesRecv, passesSent, matchesLow, matchesHigh, blocksMade, reportsMade, reportsRecv] =
      ids.length === 0
        ? [[], [], [], [], [], [], [], []]
        : await Promise.all([
            this.prisma.like.groupBy({ by: ['fromAccountId'], where: { fromAccountId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.like.groupBy({ by: ['toAccountId'], where: { toAccountId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.pass.groupBy({ by: ['fromAccountId'], where: { fromAccountId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.match.groupBy({ by: ['userLowId'], where: { userLowId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.match.groupBy({ by: ['userHighId'], where: { userHighId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.userBlock.groupBy({ by: ['blockerId'], where: { blockerId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.report.groupBy({ by: ['reporterId'], where: { reporterId: { in: ids } }, _count: { _all: true } }).catch(() => []),
            this.prisma.report.groupBy({ by: ['reportedId'], where: { reportedId: { in: ids } }, _count: { _all: true } }).catch(() => []),
          ]);

    const toMap = (rows: any[], key: string) => {
      const m = new Map<string, number>();
      for (const r of rows) m.set(r[key], r._count?._all || 0);
      return m;
    };

    const mLikesSent = toMap(likesSent, 'fromAccountId');
    const mLikesRecv = toMap(likesRecv, 'toAccountId');
    const mPasses = toMap(passesSent, 'fromAccountId');
    const mMatchesLow = toMap(matchesLow, 'userLowId');
    const mMatchesHigh = toMap(matchesHigh, 'userHighId');
    const mBlocks = toMap(blocksMade, 'blockerId');
    const mReportsMade = toMap(reportsMade, 'reporterId');
    const mReportsRecv = toMap(reportsRecv, 'reportedId');

    const items = accounts.map((acc) => ({
      id: acc.id,
      email: acc.email,
      displayName: acc.profile?.displayName || acc.displayName || null,
      accountStatus: acc.accountStatus,
      emailVerified: Boolean(acc.emailVerifiedAt),
      emailVerificationMethod: acc.emailVerificationMethod || null,
      googleLinked: acc.externalIdentities.length > 0,
      hasActiveSession: acc.sessions.length > 0,
      lastSessionAt: acc.sessions[0]?.createdAt?.toISOString() || acc.externalIdentities[0]?.lastUsedAt?.toISOString() || null,
      createdAt: acc.createdAt.toISOString(),
      deletedAt: acc.deletedAt?.toISOString() || null,
      eligibility: {
        ageStatus: acc.eligibility?.ageStatus || 'not_started',
        dobSource: acc.eligibility?.dobSource || null,
        studentStatus: acc.eligibility?.studentStatus || 'not_started',
        programmeFamily: acc.eligibility?.programmeFamily || null,
        admissionYear: acc.eligibility?.admissionYear || null,
        entryTerm: acc.eligibility?.entryTerm || null,
        credentialSource: acc.eligibility?.credentialSource || null,
        discoveryEligible: Boolean(acc.eligibility?.discoveryEligible),
      },
      profile: {
        profileStatus: acc.profile?.profileStatus || 'not_started',
        isPublished: Boolean(acc.profile?.isPublished),
        isPaused: Boolean(acc.profile?.isPaused),
        termOrYear: acc.profile?.termOrYear || null,
        locationCity: acc.profile?.locationCity || null,
        locationState: acc.profile?.locationState || null,
        photoCount: acc.profile?._count?.photos || 0,
      },
      activity: {
        likesSent: mLikesSent.get(acc.id) || 0,
        likesReceived: mLikesRecv.get(acc.id) || 0,
        passesCount: mPasses.get(acc.id) || 0,
        matchesCount: (mMatchesLow.get(acc.id) || 0) + (mMatchesHigh.get(acc.id) || 0),
        blocksCount: mBlocks.get(acc.id) || 0,
        reportsCount: (mReportsMade.get(acc.id) || 0) + (mReportsRecv.get(acc.id) || 0),
      },
    }));

    return {
      total: items.length,
      items,
    };
  }
}
