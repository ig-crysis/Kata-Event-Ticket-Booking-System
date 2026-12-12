import express, { type Express } from 'express';

import { notFoundHandler } from './middleware/notFoundHandler';
import { healthRoutes } from './modules/health/health.routes';

export function createApp(): Express {
  const app = express();
  app.use('/api/health', healthRoutes());
  app.use(notFoundHandler);
  return app;
}
