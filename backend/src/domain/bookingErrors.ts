import { ConflictError } from '../errors/AppError';

export class EventAlreadyStartedError extends ConflictError {
  constructor() {
    super('This event has already started', { code: 'EVENT_ALREADY_STARTED' });
  }
}

export class SoldOutError extends ConflictError {
  constructor() {
    super('This event is sold out', { code: 'SOLD_OUT' });
  }
}

export class InsufficientSeatsError extends ConflictError {
  constructor(available: number) {
    super(available === 1 ? 'Only 1 seat is available' : `Only ${available} seats are available`, {
      code: 'INSUFFICIENT_SEATS',
    });
  }
}

export class TotalPriceTooHighError extends ConflictError {
  constructor() {
    super('The total price is too high, please book fewer tickets', {
      code: 'TOTAL_PRICE_TOO_HIGH',
    });
  }
}
