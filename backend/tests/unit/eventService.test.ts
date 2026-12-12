import { EventService } from '../../src/modules/events/event.service';
import { InMemoryEventRepository } from '../helpers/eventFakes';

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
  let events: EventService;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    events = new EventService(repository);
  });

  describe('create', () => {
    it('stores the event with its code in uppercase', async () => {
      const event = await events.create(jazzNight);

      expect(event).toEqual({ ...jazzNight, id: 'event-1', code: 'JAZZ-2030', description: null });
      expect(repository.events).toEqual([event]);
    });
  });
});
