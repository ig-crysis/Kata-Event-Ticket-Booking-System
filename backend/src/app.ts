import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';

import type { AppDependencies } from './dependencies';
import { authRateLimit } from './middleware/authRateLimit';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { requestLogger } from './middleware/requestLogger';
import { authRoutes } from './modules/auth/auth.routes';
import { bookingRoutes } from './modules/bookings/booking.routes';
import { eventRoutes } from './modules/events/event.routes';
import { healthRoutes } from './modules/health/health.routes';

const MAX_BODY_SIZE = '20kb';

export interface AppOptions {
  /** Websites that may call the API from a browser. */
  corsOrigins: string[];
  /** Requests that one address may send to /api/auth within 15 minutes. */
  authRateLimit: number;
  /** Number of proxies in front of the app, needed to see the real address of a client. */
  trustedProxies: number;
  logRequests: boolean;
}

export function createApp(deps: AppDependencies, options: AppOptions): Express {
  const app = express();
  app.set('trust proxy', options.trustedProxies);
  if (options.logRequests) app.use(requestLogger());
  app.use(helmet());
  app.use(cors({ origin: options.corsOrigins }));
  app.use('/api/auth', authRateLimit(options.authRateLimit)); // Before any work is done.
  app.use(express.json({ limit: MAX_BODY_SIZE }));
  app.use('/api/health', healthRoutes());
  app.use('/api/auth', authRoutes(deps.authService));
  app.use('/api/events', eventRoutes(deps));
  app.use('/api/bookings', bookingRoutes(deps));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
