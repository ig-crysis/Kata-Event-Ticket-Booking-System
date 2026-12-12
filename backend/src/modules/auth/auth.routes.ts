import { Router } from 'express';

import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';

export function authRoutes(authService: AuthService): Router {
  const controller = new AuthController(authService);
  const router = Router();
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  return router;
}
