import express, { type Express } from 'express';

import type { AppDependencies } from './dependencies';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { authRoutes } from './modules/auth/auth.routes';
import { bookingRoutes } from './modules/bookings/booking.routes';
import { eventRoutes } from './modules/events/event.routes';
import { healthRoutes } from './modules/health/health.routes';

export interface AppOptions {
  /** Websites that may call the API from a browser. */
  corsOrigins: string[];
}

export function createApp(deps: AppDependencies, _options: AppOptions): Express {
  const app = express();
  app.use(express.json());
  app.use('/api/health', healthRoutes());
  app.use('/api/auth', authRoutes(deps.authService));
  app.use('/api/events', eventRoutes(deps));
  app.use('/api/bookings', bookingRoutes(deps));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
