import { ConflictError, NotFoundError } from '../errors/AppError';
import { MAX_SEATS } from './event';

export class EventNotFoundError extends NotFoundError {
  constructor() {
    super('Event not found');
  }
}

export class EventCodeTakenError extends ConflictError {
  constructor() {
    super('Another event already uses this code', { code: 'EVENT_CODE_TAKEN' });
  }
}

export class EventHasBookingsError extends ConflictError {
  constructor() {
    super('This event has confirmed bookings, so it cannot be deleted', {
      code: 'EVENT_HAS_BOOKINGS',
    });
  }
}

export class SeatsChangedError extends ConflictError {
  constructor(seatsAvailable: number) {
    super(
      `The available seats changed to ${seatsAvailable} in the meantime, please check and try again`,
      { code: 'SEATS_CHANGED' },
    );
  }
}

export class TooManySeatsError extends ConflictError {
  constructor() {
    super(`An event can have at most ${MAX_SEATS} available seats`, { code: 'TOO_MANY_SEATS' });
  }
}
