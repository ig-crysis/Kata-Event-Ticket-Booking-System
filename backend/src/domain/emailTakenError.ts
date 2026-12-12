import { ConflictError } from '../errors/AppError';

export class EmailTakenError extends ConflictError {
  constructor() {
    super('This email is already registered', { code: 'EMAIL_TAKEN' });
  }
}
