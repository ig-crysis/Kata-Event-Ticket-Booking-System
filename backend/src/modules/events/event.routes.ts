import { Router } from 'express';

import type { TokenService } from '../../domain/tokenService';
import { authenticate } from '../../middleware/authenticate';
import { requireAdmin } from '../../middleware/requireAdmin';
import { EventController } from './event.controller';
import type { EventService } from './event.service';

export function eventRoutes(eventService: EventService, tokens: TokenService): Router {
  const controller = new EventController(eventService);
  const router = Router();
  router.use(authenticate(tokens));
  router.post('/', requireAdmin, controller.create);
  router.get('/', controller.list);
  router.get('/search', controller.search); // Before /:id, or "search" would be read as an id.
  router.get('/:id', controller.getById);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.delete);
  return router;
}
