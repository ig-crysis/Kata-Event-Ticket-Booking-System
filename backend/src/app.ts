import express, { type Express } from 'express';

import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { healthRoutes } from './modules/health/health.routes';

export function createApp(): Express {
  const app = express();
  app.use(express.json());
  app.use('/api/health', healthRoutes());
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
