import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  ALL_GENDERS,
  buildDailyBandSortKey,
  getUtcDayStart,
  normalizeDatingIntention,
  parseAcademicLevelRank,
  scoreCandidate,
  type ScoringProfileInput,
} from '../src/modules/dating/discovery-scoring';
import { DiscoveryEligibilityService } from '../src/modules/dating/discovery-eligibility.service';

const baseProfile = (overrides: Partial<ScoringProfileInput> = {}): ScoringProfileInput => ({
  profileId: 'p-default',
  accountId: 'a-default',
  gender: 'WOMAN',
  termOrYear: 'Diploma Level',
  locationCity: 'Bengaluru',
  locationState: 'Karnataka',
  intention: 'LONG_TERM',
  interests: ['Coffee', 'Chess', 'Music'],
  approvedPhotoCount: 4,
  bioLength: 80,
  promptAnswerCount: 3,
  publishedAt: new Date('2026-12-20T00:00:00Z'),
  lastActiveAt: new Date('2026-12-21T00:00:00Z'),
  recentImpressionCount: 2,
  ...overrides,
});

describe('Discovery V2 Scoring & Bidirectional Matching', () => {
  const utcDayStart = getUtcDayStart(new Date('2026-12-21T15:30:00Z'));

  it('normalizes canonical and legacy dating intentions cleanly', () => {
    assert.equal(normalizeDatingIntention('LONG_TERM'), 'LONG_TERM');
    assert.equal(normalizeDatingIntention('Long-term intentional relationship'), 'LONG_TERM');
    assert.equal(normalizeDatingIntention('Open to long-term'), 'OPEN_TO_LONG_TERM');
    assert.equal(normalizeDatingIntention('Meaningful connection across distance'), 'OPEN_TO_LONG_TERM');
    assert.equal(normalizeDatingIntention('Friends first'), 'FRIENDS_FIRST');
    assert.equal(normalizeDatingIntention('Still figuring it out'), 'FIGURING_IT_OUT');
    assert.equal(normalizeDatingIntention('Short-term dating'), 'SHORT_TERM');
  });

  it('ranks academic levels ordinally', () => {
    assert.equal(parseAcademicLevelRank('Foundation Level'), 0);
    assert.equal(parseAcademicLevelRank('Diploma Level'), 1);
    assert.equal(parseAcademicLevelRank('BSc Degree Level'), 2);
    assert.equal(parseAcademicLevelRank('BS Degree Level'), 3);
  });

  it('computes high score for strong match and penalizes interest stuffing via Jaccard', () => {
    const viewer = baseProfile({ interests: ['Coffee', 'Chess', 'Music'] });
    const focusedMatch = baseProfile({
      profileId: 'p-focused',
      interests: ['Coffee', 'Chess', 'Music'],
    });
    const stuffedMatch = baseProfile({
      profileId: 'p-stuffed',
      interests: ['Coffee', 'Chess', 'Music', 'A', 'B', 'C', 'D', 'E', 'F', 'G'],
    });

    const focusedScore = scoreCandidate(viewer, focusedMatch, utcDayStart);
    const stuffedScore = scoreCandidate(viewer, stuffedMatch, utcDayStart);

    assert.ok(focusedScore >= 90 && focusedScore <= 100, `Expected high score, got ${focusedScore}`);
    assert.ok(
      focusedScore > stuffedScore,
      `Focused match (${focusedScore}) should outscore stuffed match (${stuffedScore})`,
    );
  });

  it('stays deterministic within the same UTC day and rotates tie-breaker across days', () => {
    const k1 = buildDailyBandSortKey('v1', 'c1', 84, '2026-12-21', 'secret-key');
    const k2 = buildDailyBandSortKey('v1', 'c1', 81, '2026-12-21', 'secret-key');
    const kNextDay = buildDailyBandSortKey('v1', 'c1', 84, '2026-12-22', 'secret-key');

    assert.equal(k1, k2, 'Scores 84 and 81 should share the same 080 band');
    assert.ok(k1.startsWith('080:'));
    assert.notEqual(k1, kNextDay, 'Tie-breaker must rotate across UTC days');
  });

  it('enforces strictly bidirectional gender <-> interestedIn symmetry including Everyone', () => {
    const svc = new DiscoveryEligibilityService();
    const refDate = new Date('2026-12-21T00:00:00Z');
    const makeAccount = (id: string, dob: string, prog = 'data_science_applications') => ({
      id,
      deletedAt: null,
      accountStatus: 'active',
      eligibility: {
        ageStatus: 'approved',
        studentStatus: 'approved',
        discoveryEligible: true,
        programmeFamily: prog,
        dateOfBirth: dob,
      },
    });

    const aliceAcc = makeAccount('a1', '2003-01-01');
    const bobAcc = makeAccount('a2', '2002-01-01');
    const alexAcc = makeAccount('a3', '2003-05-01');

    const alice = {
      programmeFamily: 'data_science_applications',
      gender: 'WOMAN',
      preferences: { minAge: 18, maxAge: 35, allowedProgrammes: [], interestedIn: ['MAN'], showInDiscovery: true },
      account: aliceAcc,
    };
    const bob = {
      programmeFamily: 'data_science_applications',
      gender: 'MAN',
      preferences: { minAge: 18, maxAge: 35, allowedProgrammes: [], interestedIn: [...ALL_GENDERS], showInDiscovery: true },
      account: bobAcc,
    };
    const alex = {
      programmeFamily: 'data_science_applications',
      gender: 'NON_BINARY',
      preferences: { minAge: 18, maxAge: 35, allowedProgrammes: [], interestedIn: ['WOMAN'], showInDiscovery: true },
      account: alexAcc,
    };

    // Alice (W->M) and Bob (M->Everyone) match mutually
    assert.equal(svc.evaluateReciprocalCompatibility(aliceAcc, alice, bob, refDate), true);
    assert.equal(svc.evaluateReciprocalCompatibility(bobAcc, bob, alice, refDate), true);

    // Alice (W->M) and Alex (NB->W) must NOT match even though Alex wants Women
    assert.equal(svc.evaluateReciprocalCompatibility(aliceAcc, alice, alex, refDate), false);
    assert.equal(svc.evaluateReciprocalCompatibility(alexAcc, alex, alice, refDate), false);
  });

  it('enforces hidden-age bounds server-side and optional strict intention filter', () => {
    const svc = new DiscoveryEligibilityService();
    const refDate = new Date('2026-12-21T00:00:00Z');
    const viewerAcc = {
      id: 'v1',
      deletedAt: null,
      accountStatus: 'active',
      eligibility: {
        ageStatus: 'approved',
        studentStatus: 'approved',
        discoveryEligible: true,
        programmeFamily: 'data_science_applications',
        dateOfBirth: '2004-01-01', // 22 yrs old
      },
    };
    const hiddenOlderAcc = {
      id: 'c1',
      deletedAt: null,
      accountStatus: 'active',
      eligibility: {
        ageStatus: 'approved',
        studentStatus: 'approved',
        discoveryEligible: true,
        programmeFamily: 'data_science_applications',
        dateOfBirth: '1994-01-01', // 32 yrs old
      },
    };

    const viewer = {
      programmeFamily: 'data_science_applications',
      gender: 'MAN',
      intention: 'LONG_TERM',
      preferences: {
        minAge: 18,
        maxAge: 25,
        allowedProgrammes: [],
        interestedIn: ['WOMAN'],
        strictIntentionFilter: true,
        allowedIntentions: ['LONG_TERM'],
        showInDiscovery: true,
      },
      account: viewerAcc,
    };
    const hiddenOlder = {
      programmeFamily: 'data_science_applications',
      gender: 'WOMAN',
      ageDisplayMode: 'hidden',
      intention: 'LONG_TERM',
      preferences: {
        minAge: 18,
        maxAge: 40,
        allowedProgrammes: [],
        interestedIn: ['MAN'],
        showInDiscovery: true,
      },
      account: hiddenOlderAcc,
    };
    assert.equal(
      svc.evaluateReciprocalCompatibility(viewerAcc, viewer, hiddenOlder, refDate),
      false,
      'Hidden-age candidate outside minAge/maxAge must be rejected server-side',
    );

    const shortTermPeerAcc = {
      ...hiddenOlderAcc,
      eligibility: { ...hiddenOlderAcc.eligibility, dateOfBirth: '2004-06-01' },
    };
    const shortTermPeer = {
      ...hiddenOlder,
      intention: 'SHORT_TERM',
      account: shortTermPeerAcc,
    };
    assert.equal(
      svc.evaluateReciprocalCompatibility(viewerAcc, viewer, shortTermPeer, refDate),
      false,
      'Strict intention filter must reject incompatible intention',
    );
  });
});
