import type { Booking as BookingRow, Prisma, PrismaClient } from '@prisma/client';

import type { Booking, BookingWithEvent } from '../../domain/booking';
import { TotalPriceTooHighError } from '../../domain/bookingErrors';
import { MAX_SEATS } from '../../domain/event';
import type { BookingRepository, BookingRequest } from '../../domain/bookingRepository';
import { TooManySeatsError } from '../../domain/tooManySeatsError';
import { UnauthorizedError } from '../../errors/AppError';
import { isBrokenReference } from '../../lib/prismaErrors';

/** In milliseconds. Prisma's defaults (2 and 5 seconds) are too short when a popular event goes on sale. */
const TRANSACTION_LIMITS = { maxWait: 10_000, timeout: 10_000 };
const MAX_TOTAL_PRICE = 99_999_999.99; // Decimal(10,2)

function toBooking({ totalPrice, cancelledAt, ...row }: BookingRow): Booking {
  return { ...row, totalPrice: totalPrice.toNumber(), ...(cancelledAt && { cancelledAt }) };
}

const eventSummary = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  price: true,
} satisfies Prisma.EventSelect;

type BookingWithEventRow = Prisma.BookingGetPayload<{
  include: { event: { select: typeof eventSummary } };
}>;

function toBookingWithEvent({ event, ...booking }: BookingWithEventRow): BookingWithEvent {
  return { ...toBooking(booking), event: { ...event, price: event.price.toNumber() } };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Checks the rules and takes the seats in one conditional UPDATE. Parallel requests for the same
   * event wait for each other there, and each one checks the seats that the previous one left.
   */
  async create(request: BookingRequest): Promise<Booking | null> {
    if (request.tickets > MAX_SEATS) return null; // The database cannot even compare this number.

    try {
      return await this.takeSeatsAndBook(request);
    } catch (error) {
      // The seats are locked, so only the user can be missing: their account is gone.
      if (isBrokenReference(error)) throw new UnauthorizedError('Please log in again');
      throw error;
    }
  }

  private async takeSeatsAndBook(request: BookingRequest): Promise<Booking | null> {
    const { eventId, tickets, bookedAt } = request;
    const row = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets }, startsAt: { gt: bookedAt } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (count === 0) return null;

      // The update locked the event, so its price cannot change before the booking is stored.
      const { price } = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const totalPrice = price.mul(tickets);
      if (totalPrice.gt(MAX_TOTAL_PRICE)) throw new TotalPriceTooHighError(); // Rolls back.
      return tx.booking.create({ data: { ...request, totalPrice } });
    }, TRANSACTION_LIMITS);
    return row && toBooking(row);
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: { select: eventSummary } },
      orderBy: [{ bookedAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map(toBookingWithEvent);
  }

  async findById(id: string): Promise<BookingWithEvent | null> {
    const row = await this.prisma.booking.findUnique({
      where: { id },
      include: { event: { select: eventSummary } },
    });
    return row && toBookingWithEvent(row);
  }

  /**
   * Changes the status in one conditional UPDATE. Parallel cancellations of the same booking wait
   * for each other there, and only the first one still finds it confirmed.
   */
  async cancel(id: string, cancelledAt: Date): Promise<Booking | null> {
    const row = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.booking.updateMany({
        where: { id, status: 'CONFIRMED', event: { startsAt: { gt: cancelledAt } } },
        data: { status: 'CANCELLED', cancelledAt },
      });
      if (changed.count === 0) return null;

      const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
      const returned = await tx.event.updateMany({
        where: { id: booking.eventId, seatsAvailable: { lte: MAX_SEATS - booking.tickets } },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      if (returned.count === 0) throw new TooManySeatsError(); // Rolls back.
      return booking;
    }, TRANSACTION_LIMITS);
    return row && toBooking(row);
  }
}
