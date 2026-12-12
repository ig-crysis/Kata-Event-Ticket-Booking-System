import type { Booking as BookingRow, PrismaClient } from '@prisma/client';

import type { Booking } from '../../domain/booking';
import type { BookingRepository, BookingRequest } from '../../domain/bookingRepository';

function toBooking({ totalPrice, cancelledAt, ...row }: BookingRow): Booking {
  return { ...row, totalPrice: totalPrice.toNumber(), ...(cancelledAt && { cancelledAt }) };
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(request: BookingRequest): Promise<Booking | null> {
    const row = await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: request.eventId } });
      if (!event || event.startsAt <= request.bookedAt) return null;
      if (event.seatsAvailable < request.tickets) return null;

      await tx.event.update({
        where: { id: event.id },
        data: { seatsAvailable: event.seatsAvailable - request.tickets },
      });
      return tx.booking.create({
        data: { ...request, totalPrice: event.price.mul(request.tickets) },
      });
    });
    return row && toBooking(row);
  }
}
