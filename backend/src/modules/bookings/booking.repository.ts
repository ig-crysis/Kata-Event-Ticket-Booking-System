import type { PrismaClient } from '@prisma/client';

import type { Booking } from '../../domain/booking';
import type { BookingRepository, BookingRequest } from '../../domain/bookingRepository';

export class PrismaBookingRepository implements BookingRepository {
  constructor(_prisma: PrismaClient) {}

  async create(_request: BookingRequest): Promise<Booking> {
    throw new Error('Not implemented');
  }
}
