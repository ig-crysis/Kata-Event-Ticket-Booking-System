import type { Request, Response } from 'express';

import { parseId } from '../../lib/parseId';
import { authenticatedUser } from '../../middleware/authenticate';
import { parseTicketCount } from './booking.schemas';
import type { BookingService } from './booking.service';

export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookings.book({
      userId: authenticatedUser(req).id,
      eventId: parseId(req.params),
      tickets: parseTicketCount(req.body),
    });
    res.status(201).json(booking);
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.bookings.listForUser(authenticatedUser(req).id));
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookings.cancel({
      userId: authenticatedUser(req).id,
      bookingId: parseId(req.params),
    });
    res.json(booking);
  };
}
