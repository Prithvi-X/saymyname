import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { RateLimitExceededException } from './rate-limiting.service';

/**
 * Ensures 429 responses always include standard Retry-After and RateLimit-* headers and uniform JSON payload.
 */
@Catch(RateLimitExceededException)
export class RateLimitExceptionFilter implements ExceptionFilter {
  catch(exception: RateLimitExceededException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    res.setHeader('Retry-After', String(exception.retryAfterSec));
    res.setHeader('RateLimit-Limit', String(exception.limit));
    res.setHeader('RateLimit-Remaining', '0');
    res.setHeader('RateLimit-Reset', String(exception.resetEpochSec));

    const body = exception.getResponse();
    res.status(exception.getStatus()).json(body);
  }
}
