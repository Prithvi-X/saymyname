import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { CryptoService } from '../identity/security/crypto.service';
import {
  RATE_LIMIT_POLICY_METADATA,
  RATE_LIMIT_SKIP_METADATA,
  RateLimitPolicyName,
} from './rate-limit-policy';
import { RateLimitKeyService } from './rate-limit-key.service';
import { RateLimitingService } from './rate-limiting.service';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimitingService: RateLimitingService,
    private readonly keyService: RateLimitKeyService,
    @Optional() private readonly cryptoService?: CryptoService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true;
    }

    const skip = this.reflector.getAllAndOverride<boolean>(RATE_LIMIT_SKIP_METADATA, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request & { user?: { sub?: string }; clientIp?: string }>();
    const res = context.switchToHttp().getResponse<Response>();

    const clientIp = this.keyService.extractClientIp(req);
    req.clientIp = clientIp;

    const accountId = this.resolveAccountIdPassively(req);
    const declaredPolicy = this.reflector.getAllAndOverride<RateLimitPolicyName>(
      RATE_LIMIT_POLICY_METADATA,
      [context.getHandler(), context.getClass()],
    );

    const policyName: RateLimitPolicyName =
      declaredPolicy || (accountId ? 'default_authenticated' : 'default_anonymous');

    const rawReviewerId = req.headers['x-smn-reviewer-id'];
    const reviewerId =
      typeof rawReviewerId === 'string'
        ? rawReviewerId.trim() || null
        : Array.isArray(rawReviewerId)
          ? rawReviewerId[0]?.trim() || null
          : null;

    const bodyEmail =
      req.body && typeof req.body === 'object' && typeof (req.body as any).email === 'string'
        ? (req.body as any).email
        : null;

    const summary = await this.rateLimitingService.enforcePolicy({
      policyName,
      clientIp,
      email: bodyEmail,
      accountId,
      params: req.params as Record<string, string | undefined>,
      reviewerId,
    });

    if (summary && typeof res?.setHeader === 'function') {
      res.setHeader('RateLimit-Limit', String(summary.limit));
      res.setHeader('RateLimit-Remaining', String(summary.remaining));
      res.setHeader('RateLimit-Reset', String(summary.resetEpochSec));
    }

    return true;
  }

  /**
   * Resolves authenticated accountId before JwtAuthGuard runs so global APP_GUARD
   * enforces per-account quotas on the first pass without bypassing JwtAuthGuard on invalid tokens.
   */
  private resolveAccountIdPassively(req: Request & { user?: { sub?: string } }): string | null {
    if (req.user?.sub) {
      return req.user.sub;
    }
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ') || !this.cryptoService) {
      return null;
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return null;
    }
    try {
      const payload = this.cryptoService.verifyJwt(token);
      return typeof payload?.sub === 'string' ? payload.sub : null;
    } catch {
      return null;
    }
  }
}
