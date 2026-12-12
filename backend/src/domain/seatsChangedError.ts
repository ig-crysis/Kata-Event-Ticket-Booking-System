import { ConflictError } from '../errors/AppError';

export class SeatsChangedError extends ConflictError {
  constructor(seatsAvailable: number) {
    super(
      `The available seats changed to ${seatsAvailable} in the meantime, please check and try again`,
      { code: 'SEATS_CHANGED' },
    );
  }
}
