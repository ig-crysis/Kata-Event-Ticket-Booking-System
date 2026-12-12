import type { NextFunction, Request, Response } from 'express';

export function requireAdmin(_req: Request, _res: Response, _next: NextFunction): void {
  throw new Error('Not implemented');
}
