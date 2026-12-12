import { ConflictError } from '../errors/AppError';

export class EventHasBookingsError extends ConflictError {
  constructor() {
    super('This event has confirmed bookings, so it cannot be deleted', {
      code: 'EVENT_HAS_BOOKINGS',
    });
  }
}
