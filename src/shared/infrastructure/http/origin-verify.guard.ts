import { createHash, timingSafeEqual } from 'node:crypto';
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Env } from '../../../config/env.validation.js';

/** Set by the edge Worker (mybuds-web/worker/index.ts) on every /api/* request. */
export const ORIGIN_VERIFY_HEADER = 'X-Origin-Verify';

const SKIP_ORIGIN_VERIFY = 'skipOriginVerify';

/**
 * Marks a route that is called directly, not through the edge
 * (Render's health check, the deploy smoke test).
 */
export const SkipOriginVerify = () => SetMetadata(SKIP_ORIGIN_VERIFY, true);

/**
 * Only requests that came through the edge Worker reach a route: they carry
 * the secret the Worker adds. Everyone else calling Render's URL directly gets 403.
 * (≈ CloudFront's "origin custom header" checked by the origin.)
 */
@Injectable()
export class OriginVerifyGuard implements CanActivate {
  /** Undefined = check off (development, tests). Production always has it (env validation). */
  private readonly expected?: Buffer;

  constructor(
    config: ConfigService<Env, true>,
    private readonly reflector: Reflector,
  ) {
    const secret = config.get('ORIGIN_VERIFY_SECRET', { infer: true });
    this.expected = secret ? digest(secret) : undefined;
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.expected) return true;

    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ORIGIN_VERIFY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    const received = context
      .switchToHttp()
      .getRequest<Request>()
      .get(ORIGIN_VERIFY_HEADER);
    // Compare fixed-size digests in constant time: a plain === returns faster the
    // earlier the first wrong character is, which leaks the secret bit by bit.
    if (received && timingSafeEqual(digest(received), this.expected)) {
      return true;
    }
    throw new ForbiddenException();
  }
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}
