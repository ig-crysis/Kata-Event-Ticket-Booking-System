import type { NextFunction, Request, RequestHandler, Response } from 'express';

import type { TokenService } from '../domain/tokenService';
import type { Role } from '../domain/user';
import { UnauthorizedError } from '../errors/AppError';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by authenticate. */
    user?: { id: string; role: Role };
  }
}

const BEARER_TOKEN = /^Bearer (\S+)$/i;

/** Requires a valid login token and puts its user on the request. */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const token = BEARER_TOKEN.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedError('Please log in first');

    const { userId, role } = tokens.verify(token);
    req.user = { id: userId, role };
    next();
  };
}

/** The user that authenticate put on the request. */
export function authenticatedUser(req: Request): NonNullable<Request['user']> {
  if (!req.user) throw new UnauthorizedError('Please log in first');
  return req.user;
}
