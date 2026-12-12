import { NotFoundError } from '../errors/AppError';

export class EventNotFoundError extends NotFoundError {
  constructor() {
    super('Event not found');
  }
}
