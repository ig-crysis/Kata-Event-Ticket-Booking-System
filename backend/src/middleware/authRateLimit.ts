import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';

import { AppError } from '../errors/AppError';

const WINDOW_MINUTES = 15;

/** Slows down password guessing and mass registration. Counts are kept in memory per address. */
export function authRateLimit(limit: number): RequestHandler {
  return rateLimit({
    windowMs: WINDOW_MINUTES * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Without a trusted proxy the X-Forwarded-For header is ignored on purpose.
    validate: { xForwardedForHeader: false },
    handler: (_req, _res, next) => {
      const message = `Too many attempts, please try again in ${WINDOW_MINUTES} minutes`;
      next(new AppError(message, 429, 'TOO_MANY_REQUESTS'));
    },
  });
}
