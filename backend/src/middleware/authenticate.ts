import type { NextFunction, Request, RequestHandler, Response } from 'express';

import type { TokenService } from '../domain/tokenService';
import type { Role } from '../domain/user';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by authenticate. */
    user?: { id: string; role: Role };
  }
}

export function authenticate(_tokens: TokenService): RequestHandler {
  return (_req: Request, _res: Response, _next: NextFunction) => {
    throw new Error('Not implemented');
  };
}
