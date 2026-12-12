import express, { type Express } from 'express';

import { getHealth } from './modules/health/health.controller';

export function createApp(): Express {
  const app = express();
  app.get('/api/health', getHealth);
  return app;
}
