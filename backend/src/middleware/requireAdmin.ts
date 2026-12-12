import type { NextFunction, Request, Response } from 'express';

import { ForbiddenError } from '../errors/AppError';

/** Use after authenticate. Refuses everyone who is not an admin. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') throw new ForbiddenError('Only admins can do this');
  next();
}
