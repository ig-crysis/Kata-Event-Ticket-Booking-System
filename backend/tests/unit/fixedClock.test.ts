import { FixedClock } from '../helpers/fixedClock';

describe('FixedClock', () => {
  it('always returns the time it was given', () => {
    const clock = new FixedClock('2030-06-15T18:30:00.000Z');

    expect(clock.now().toISOString()).toBe('2030-06-15T18:30:00.000Z');
    expect(clock.now()).toEqual(clock.now());
  });

  it('can be moved to another time', () => {
    const clock = new FixedClock();

    clock.set('2031-01-01T00:00:00.000Z');

    expect(clock.now().toISOString()).toBe('2031-01-01T00:00:00.000Z');
  });
});
