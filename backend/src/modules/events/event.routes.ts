import { Router } from 'express';

import { EventController } from './event.controller';
import type { EventService } from './event.service';

export function eventRoutes(eventService: EventService): Router {
  const controller = new EventController(eventService);
  const router = Router();
  router.post('/', controller.create);
  return router;
}
