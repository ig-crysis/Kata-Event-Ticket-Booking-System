import type { Event as EventRow, Prisma, PrismaClient } from '@prisma/client';

import { type Event, MAX_SEATS } from '../../domain/event';
import { EventCodeTakenError } from '../../domain/eventCodeTakenError';
import { EventHasBookingsError } from '../../domain/eventHasBookingsError';
import type {
  EventChanges,
  EventFilters,
  EventRepository,
  NewEvent,
} from '../../domain/eventRepository';
import { TooManySeatsError } from '../../domain/tooManySeatsError';
import { isBrokenReference, isMissingRecord, isUniqueViolation } from '../../lib/prismaErrors';

/** A number keeps all digits of a Decimal(10,2), so the API can return prices as numbers. */
function toEvent(row: EventRow): Event {
  return { ...row, price: row.price.toNumber() };
}

/** Prisma does not escape LIKE wildcards, so without this a search for "%" would match everything. */
function containing(text: string): Prisma.StringFilter {
  return { contains: text.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' };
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

  async findStartingAfter(moment: Date, filters: EventFilters = {}): Promise<Event[]> {
    const { nameContains = [], venueContains, category, from, to, minPrice, maxPrice } = filters;
    const rows = await this.prisma.event.findMany({
      where: {
        AND: nameContains.map((part) => ({ name: containing(part) })),
        venue: venueContains === undefined ? undefined : containing(venueContains),
        category,
        startsAt: { gt: moment, gte: from, lte: to },
        price: { gte: minPrice, lte: maxPrice },
      },
      orderBy: [{ startsAt: 'asc' }, { code: 'asc' }],
    });
    return rows.map(toEvent);
  }

  async update(id: string, changes: EventChanges, expectedSeats?: number): Promise<Event | null> {
    try {
      const where = { id, seatsAvailable: expectedSeats };
      return toEvent(await this.prisma.event.update({ where, data: changes }));
    } catch (error) {
      if (isMissingRecord(error)) return null;
      if (isUniqueViolation(error)) throw new EventCodeTakenError();
      throw error;
    }
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    const { count } = await this.prisma.event.updateMany({
      where: { id, seatsAvailable: { lte: MAX_SEATS - seats } },
      data: { seatsAvailable: { increment: seats } },
    });
    const event = await this.findById(id);
    if (event && count === 0) throw new TooManySeatsError();
    return event;
  }

  async delete(id: string): Promise<boolean> {
    try {
      const [, { count }] = await this.prisma.$transaction([
        this.prisma.booking.deleteMany({ where: { eventId: id, status: 'CANCELLED' } }),
        this.prisma.event.deleteMany({ where: { id } }),
      ]);
      return count === 1;
    } catch (error) {
      // A confirmed booking still points to the event. The cancelled ones are restored.
      if (isBrokenReference(error)) throw new EventHasBookingsError();
      throw error;
    }
  }
}
