import { ConflictError } from '../errors/AppError';
import { MAX_SEATS } from './event';

export class TooManySeatsError extends ConflictError {
  constructor() {
    super(`An event can have at most ${MAX_SEATS} available seats`, { code: 'TOO_MANY_SEATS' });
  }
}
