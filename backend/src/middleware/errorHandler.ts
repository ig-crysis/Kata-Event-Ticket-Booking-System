import type { NextFunction, Request, Response } from 'express';

import { AppError, ValidationError } from '../errors/AppError';

/** body-parser marks JSON syntax errors with this type. */
function isMalformedJson(err: unknown): boolean {
  return err instanceof SyntaxError && 'type' in err && err.type === 'entity.parse.failed';
}

/** Returns the AppError to report, or undefined when the error is unexpected. */
function toAppError(err: unknown): AppError | undefined {
  if (err instanceof AppError) return err;
  if (isMalformedJson(err)) {
    return new ValidationError('Request body is not valid JSON', { code: 'INVALID_JSON' });
  }
  return undefined;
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
