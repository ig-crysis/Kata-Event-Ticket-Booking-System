import { Router } from 'express';

import type { TokenService } from '../../domain/tokenService';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { BookingController } from '../bookings/booking.controller';
import type { BookingService } from '../bookings/booking.service';
import { EventController } from './event.controller';
import type { EventService } from './event.service';

export interface EventRouteDependencies {
  eventService: EventService;
  bookingService: BookingService;
  tokenService: TokenService;
}

export function eventRoutes(deps: EventRouteDependencies): Router {
  const controller = new EventController(deps.eventService);
  const bookings = new BookingController(deps.bookingService);
  const router = Router();
  router.use(authenticate(deps.tokenService));
  router.post('/', requireAdmin, controller.create);
  router.get('/', controller.list);
  router.get('/search', controller.search); // Before /:id, or "search" would be read as an id.
  router.get('/:id', controller.getById);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.delete);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);
  router.post('/:id/book', bookings.book);
  return router;
}
