import express, { type Express } from 'express';

import type { AppDependencies } from './dependencies';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { authRoutes } from './modules/auth/auth.routes';
import { healthRoutes } from './modules/health/health.routes';

export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.use(express.json());
  app.use('/api/health', healthRoutes());
  app.use('/api/auth', authRoutes(deps.authService));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
