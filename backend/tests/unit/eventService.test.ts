import { EventService } from '../../src/modules/events/event.service';
import { InMemoryEventRepository } from '../helpers/eventFakes';
import { FixedClock } from '../helpers/fixedClock';

const jazzNight = {
  code: 'jazz-2030',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'CONCERT' as const,
  startsAt: new Date('2030-06-01T19:30:00.000Z'),
  price: 499.5,
  seatsAvailable: 120,
};

describe('EventService', () => {
  let repository: InMemoryEventRepository;
  let clock: FixedClock;
  let events: EventService;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    clock = new FixedClock('2030-01-01T12:00:00.000Z');
    events = new EventService(repository, clock);
  });

  describe('create', () => {
    it('stores the event with its code in uppercase', async () => {
      const event = await events.create(jazzNight);

      expect(event).toEqual({ ...jazzNight, id: 'event-1', code: 'JAZZ-2030', description: null });
      expect(repository.events).toEqual([event]);
    });

    it.each(['2030-01-01T12:00:00.000Z', '2029-12-31T23:59:59.000Z'])(
      'refuses an event that starts now or earlier (%s)',
      async (startsAt) => {
        await expect(
          events.create({ ...jazzNight, startsAt: new Date(startsAt) }),
        ).rejects.toMatchObject({
          code: 'VALIDATION_ERROR',
          details: [{ field: 'startsAt', message: 'Start must be in the future' }],
        });
        expect(repository.events).toHaveLength(0);
      },
    );

    it('accepts an event that starts a moment from now', async () => {
      const startsAt = new Date('2030-01-01T12:00:00.001Z');

      await expect(events.create({ ...jazzNight, startsAt })).resolves.toMatchObject({ startsAt });
    });
  });

  describe('getById', () => {
    it('returns the event', async () => {
      const created = await events.create(jazzNight);

      await expect(events.getById(created.id)).resolves.toEqual(created);
    });

    it('fails with 404 for an unknown id', async () => {
      await expect(events.getById('event-99')).rejects.toMatchObject({
        statusCode: 404,
        code: 'NOT_FOUND',
        message: 'Event not found',
      });
    });
  });

  describe('update', () => {
    it('changes only the given fields and puts a new code in uppercase', async () => {
      const created = await events.create(jazzNight);

      const updated = await events.update(created.id, { code: 'blues-1', price: 10 });

      expect(updated).toEqual({ ...created, code: 'BLUES-1', price: 10 });
    });

    it('fails with 404 for an unknown id', async () => {
      await expect(events.update('event-99', { price: 10 })).rejects.toMatchObject({
        statusCode: 404,
        message: 'Event not found',
      });
    });
  });

  describe('update rules', () => {
    it('refuses a new start that is not in the future', async () => {
      const created = await events.create(jazzNight);

      await expect(
        events.update(created.id, { startsAt: new Date('2030-01-01T12:00:00.000Z') }),
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
        details: [{ field: 'startsAt', message: 'Start must be in the future' }],
      });
      expect(repository.events[0]?.startsAt).toEqual(jazzNight.startsAt);
    });

    it('still lets other fields of a past event change', async () => {
      const created = await events.create(jazzNight);
      clock.set('2031-01-01T00:00:00.000Z');

      await expect(events.update(created.id, { venue: 'Archive' })).resolves.toMatchObject({
        venue: 'Archive',
      });
    });
  });

  describe('delete', () => {
    it('removes the event', async () => {
      const created = await events.create(jazzNight);

      await events.delete(created.id);

      expect(repository.events).toHaveLength(0);
    });

    it('fails with 404 for an unknown id', async () => {
      await expect(events.delete('event-99')).rejects.toMatchObject({
        statusCode: 404,
        message: 'Event not found',
      });
    });
  });

  describe('listUpcoming', () => {
    it('follows the clock: an event leaves the list once it starts', async () => {
      const event = await events.create(jazzNight);

      clock.set('2030-06-01T19:29:59.999Z');
      await expect(events.listUpcoming()).resolves.toEqual([event]);

      clock.set('2030-06-01T19:30:00.000Z');
      await expect(events.listUpcoming()).resolves.toEqual([]);
    });
  });

  describe('search', () => {
    it('passes the filters on together with the current time', async () => {
      const find = jest.spyOn(repository, 'findStartingAfter');

      await events.search({ category: 'CONCERT', maxPrice: 500 });

      expect(find).toHaveBeenCalledWith(clock.now(), { category: 'CONCERT', maxPrice: 500 });
    });
  });
});
