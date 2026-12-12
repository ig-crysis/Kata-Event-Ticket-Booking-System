import type { Request, Response } from 'express';

import { parseInput } from '../../lib/parseInput';
import { loginSchema, registerSchema } from './auth.schemas';
import type { AuthService } from './auth.service';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = parseInput(registerSchema, req.body);
    res.status(201).json(await this.auth.register(input));
  };

  login = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.auth.login(parseInput(loginSchema, req.body)));
  };
}
