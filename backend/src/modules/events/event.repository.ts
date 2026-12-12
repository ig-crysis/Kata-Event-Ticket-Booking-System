import type { Event as EventRow, PrismaClient } from '@prisma/client';

import type { Event } from '../../domain/event';
import type { EventRepository, NewEvent } from '../../domain/eventRepository';

/** A number keeps all digits of a Decimal(10,2), so the API can return prices as numbers. */
function toEvent(row: EventRow): Event {
  return { ...row, price: row.price.toNumber() };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(event: NewEvent): Promise<Event> {
    return toEvent(await this.prisma.event.create({ data: event }));
  }
}
