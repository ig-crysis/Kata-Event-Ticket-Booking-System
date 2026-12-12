import type { NextFunction, Request, Response } from 'express';

import { AppError, ValidationError } from '../errors/AppError';

/** Express and body-parser put a 4xx status on errors caused by the request itself. */
function isClientError(err: unknown): err is Error & { status: number } {
  return (
    err instanceof Error &&
    'status' in err &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500
  );
}

/** body-parser marks JSON syntax errors with this type. */
function isMalformedJson(err: Error): boolean {
  return 'type' in err && err.type === 'entity.parse.failed';
}

/** Returns the AppError to report, or undefined when the error is unexpected. */
function toAppError(err: unknown): AppError | undefined {
  if (err instanceof AppError) return err;
  if (!isClientError(err)) return undefined;
  if (isMalformedJson(err)) {
    return new ValidationError('Request body is not valid JSON', { code: 'INVALID_JSON' });
  }

  switch (err.status) {
    case 413:
      return new AppError('Request body is too large', 413, 'PAYLOAD_TOO_LARGE');
    case 415:
      return new AppError('Request body encoding is not supported', 415, 'UNSUPPORTED_MEDIA_TYPE');
    default:
      return new AppError('The request could not be read', err.status, 'BAD_REQUEST');
  }
}

/** Express only treats this as error middleware because it declares four parameters. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const appError = toAppError(err);

  if (!appError) {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
    return;
  }

  const { statusCode, code, message, details } = appError;
  res.status(statusCode).json({ error: { code, message, details } });
}
