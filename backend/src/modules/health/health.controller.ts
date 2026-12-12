import type { Request, Response } from 'express';

export function getHealth(_req: Request, _res: Response): void {
  throw new Error('Not implemented');
}
