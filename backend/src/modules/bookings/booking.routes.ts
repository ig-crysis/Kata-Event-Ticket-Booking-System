import { Router } from 'express';

import type { TokenService } from '../../domain/tokenService';
import { authenticate } from '../../middleware/authenticate';
import { BookingController } from './booking.controller';
import type { BookingService } from './booking.service';

export interface BookingRouteDependencies {
  bookingService: BookingService;
  tokenService: TokenService;
}

export function bookingRoutes(deps: BookingRouteDependencies): Router {
  const controller = new BookingController(deps.bookingService);
  const router = Router();
  router.use(authenticate(deps.tokenService));
  router.get('/me', controller.listMine);
  router.post('/:id/cancel', controller.cancel);
  return router;
}
