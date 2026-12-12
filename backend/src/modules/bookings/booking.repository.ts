import type { Booking as BookingRow, PrismaClient } from '@prisma/client';

import type { Booking } from '../../domain/booking';
import type { BookingRepository, BookingRequest } from '../../domain/bookingRepository';

const MAX_INTEGER = 2_147_483_647; // PostgreSQL integer

function toBooking({ totalPrice, cancelledAt, ...row }: BookingRow): Booking {
  return { ...row, totalPrice: totalPrice.toNumber(), ...(cancelledAt && { cancelledAt }) };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Checks the rules and takes the seats in one conditional UPDATE. Parallel requests for the same
   * event wait for each other there, and each one checks the seats that the previous one left.
   */
  async create(request: BookingRequest): Promise<Booking | null> {
    const { eventId, tickets, bookedAt } = request;
    if (tickets > MAX_INTEGER) return null; // No event has this many seats.

    const row = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets }, startsAt: { gt: bookedAt } },
        data: { seatsAvailable: { decrement: tickets } },
      });
      if (count === 0) return null;

      // The update locked the event, so its price cannot change before the booking is stored.
      const { price } = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      return tx.booking.create({ data: { ...request, totalPrice: price.mul(tickets) } });
    });
    return row && toBooking(row);
  }
}
