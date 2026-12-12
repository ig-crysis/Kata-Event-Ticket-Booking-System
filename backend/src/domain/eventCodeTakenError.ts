import { ConflictError } from '../errors/AppError';

export class EventCodeTakenError extends ConflictError {
  constructor() {
    super('Another event already uses this code', { code: 'EVENT_CODE_TAKEN' });
  }
}
