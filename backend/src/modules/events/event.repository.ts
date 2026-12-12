import type { Event as EventRow, PrismaClient } from '@prisma/client';

import type { Event } from '../../domain/event';
import { EventCodeTakenError } from '../../domain/eventCodeTakenError';
import type { EventChanges, EventRepository, NewEvent } from '../../domain/eventRepository';
import { isMissingRecord, isUniqueViolation } from '../../lib/prismaErrors';

/** A number keeps all digits of a Decimal(10,2), so the API can return prices as numbers. */
function toEvent(row: EventRow): Event {
  return { ...row, price: row.price.toNumber() };
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(event: NewEvent): Promise<Event> {
    try {
      return toEvent(await this.prisma.event.create({ data: event }));
    } catch (error) {
      if (isUniqueViolation(error)) throw new EventCodeTakenError();
      throw error;
    }
  }

  async findById(id: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row && toEvent(row);
  }

  async findStartingAfter(moment: Date): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: { startsAt: { gt: moment } },
      orderBy: [{ startsAt: 'asc' }, { code: 'asc' }],
    });
    return rows.map(toEvent);
  }

  async update(id: string, changes: EventChanges): Promise<Event | null> {
    try {
      return toEvent(await this.prisma.event.update({ where: { id }, data: changes }));
    } catch (error) {
      if (isMissingRecord(error)) return null;
      if (isUniqueViolation(error)) throw new EventCodeTakenError();
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    const { count } = await this.prisma.event.deleteMany({ where: { id } });
    return count === 1;
  }
}
