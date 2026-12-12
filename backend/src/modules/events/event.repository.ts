import type { PrismaClient } from '@prisma/client';

import type { Event } from '../../domain/event';
import type { EventRepository, NewEvent } from '../../domain/eventRepository';

export class PrismaEventRepository implements EventRepository {
  constructor(_prisma: PrismaClient) {}

  async create(_event: NewEvent): Promise<Event> {
    throw new Error('Not implemented');
  }
}
