import type { Clock } from '../../src/domain/clock';

export class FixedClock implements Clock {
  private current: Date;

  constructor(isoDate = '2030-01-01T12:00:00.000Z') {
    this.current = new Date(isoDate);
  }

  now(): Date {
    return new Date(this.current);
  }

  set(isoDate: string): void {
    this.current = new Date(isoDate);
  }
}
