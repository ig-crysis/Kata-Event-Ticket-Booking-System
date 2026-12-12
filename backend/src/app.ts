import express, { type Express } from 'express';

import { healthRoutes } from './modules/health/health.routes';

export function createApp(): Express {
  const app = express();
  app.use('/api/health', healthRoutes());
  return app;
}
