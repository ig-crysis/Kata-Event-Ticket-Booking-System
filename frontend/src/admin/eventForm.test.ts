import { jazzNight } from '../test/events';
import {
  checkEvent,
  EMPTY_EVENT_FORM,
  type EventFormValues,
  timeZoneName,
  toEventChanges,
  toFormValues,
  toNewEvent,
} from './eventForm';

const KOLKATA = 'Asia/Kolkata';
const NEW_YORK = 'America/New_York';

const now = Date.parse('2030-01-01T00:00:00.000Z');

/** Jazz Night as the form shows it in India. */
const values: EventFormValues = {
  code: 'JAZZ-1',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'CONCERT',
  startsAt: '2030-01-05T19:30',
  price: '499.5',
  seatsAvailable: '120',
  description: '',
};

const check = (changes: Partial<EventFormValues>) => checkEvent({ ...values, ...changes }, now);

beforeEach(() => {
  vi.stubEnv('TZ', KOLKATA);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('timeZoneName', () => {
  it.each([
    [KOLKATA, 'India Standard Time'],
    [NEW_YORK, 'Eastern Time'],
  ])('names the time zone %s', (timeZone, name) => {
    vi.stubEnv('TZ', timeZone);

    expect(timeZoneName()).toBe(name);
  });
});

describe('toFormValues', () => {
  it('turns an event into texts', () => {
    expect(toFormValues(jazzNight)).toEqual(values);
  });

  it.each([
    ['winter', '2030-01-05T14:00:00.000Z', '2030-01-05T09:00'],
    ['summer', '2030-07-05T14:00:00.000Z', '2030-07-05T10:00'],
    ['the evening before', '2030-01-05T03:07:00.000Z', '2030-01-04T22:07'],
  ])('shows a start in %s in the time zone of the person', (_case, startsAt, text) => {
    vi.stubEnv('TZ', NEW_YORK);

    expect(toFormValues({ ...jazzNight, startsAt }).startsAt).toBe(text);
  });
});

describe('checkEvent', () => {
  it('accepts an event that is complete', () => {
    expect(check({})).toEqual({});
    expect(check({ description: 'An evening of live jazz' })).toEqual({});
  });

  it('asks for everything that is missing, except the description', () => {
    expect(checkEvent(EMPTY_EVENT_FORM, now)).toEqual({
      code: 'Code is required',
      name: 'Name is required',
      venue: 'Venue is required',
      category: 'Choose a category',
      startsAt: 'Start must be a date and time',
      price: 'Price must be a number',
      seatsAvailable: 'Seats must be a whole number of 0 or more',
    });
  });

  it.each([
    ['   ', 'Code is required'],
    ['AB', 'Code must be 3 to 20 letters, digits or hyphens'],
    ['A'.repeat(21), 'Code must be 3 to 20 letters, digits or hyphens'],
    ['JAZZ 1', 'Code must be 3 to 20 letters, digits or hyphens'],
    ['JÄZZ', 'Code must be 3 to 20 letters, digits or hyphens'],
    ['abc', undefined],
    [` ${'a'.repeat(20)} `, undefined],
  ])('checks the code "%s"', (code, message) => {
    expect(check({ code }).code).toBe(message);
  });

  it.each([
    ['name', 'Name'],
    ['venue', 'Venue'],
  ] as const)('checks the %s', (field, label) => {
    expect(check({ [field]: '   ' })).toEqual({ [field]: `${label} is required` });
    expect(check({ [field]: 'a'.repeat(201) })).toEqual({ [field]: `${label} is too long` });
    expect(check({ [field]: ` ${'a'.repeat(200)} ` })).toEqual({});
    expect(check({ [field]: 'Jazz \0' })).toEqual({
      [field]: `${label} contains an invalid character`,
    });
  });

  it('checks the description', () => {
    expect(check({ description: 'a'.repeat(2001) }).description).toBe('Description is too long');
    expect(check({ description: ` ${'a'.repeat(2000)} ` })).toEqual({});
    expect(check({ description: 'Half an emoji: \ud83c' }).description).toBe(
      'Description contains an invalid character',
    );
    expect(check({ description: 'A whole one: 🎷\non two lines' })).toEqual({});
  });

  it('refuses a category that does not exist', () => {
    expect(check({ category: 'OPERA' })).toEqual({ category: 'Choose a category' });
  });

  it.each([
    ['', 'Price must be a number'],
    ['free', 'Price must be a number'],
    ['499,50', 'Price must be a number'],
    ['1e3', 'Price must be a number'],
    ['-1', 'Price must be 0 or more'],
    ['0.001', 'Price can have at most 2 decimals'],
    ['0.0000001', 'Price can have at most 2 decimals'],
    ['99999999.99', undefined],
    ['100000000', 'Price is too high'],
    ['0', undefined],
    [' .5 ', undefined],
    ['499.50', undefined],
  ])('checks the price "%s"', (price, message) => {
    expect(check({ price }).price).toBe(message);
  });

  it.each([
    ['', 'Seats must be a whole number of 0 or more'],
    ['ten', 'Seats must be a whole number of 0 or more'],
    ['-1', 'Seats must be a whole number of 0 or more'],
    ['1.5', 'Seats must be a whole number of 0 or more'],
    ['2147483647', undefined],
    ['2147483648', 'Too many seats'],
    ['9'.repeat(400), 'Too many seats'],
    ['0', undefined],
  ])('checks the seats "%s"', (seatsAvailable, message) => {
    expect(check({ seatsAvailable }).seatsAvailable).toBe(message);
  });

  it.each([
    ['2030-01-01T05:29', 'Start must be in the future'],
    ['2030-01-01T05:30', 'Start must be in the future'], // Exactly now.
    ['2030-01-01T05:31', undefined],
    ['0030-01-05T19:30', 'Start must be in the future'],
    ['2030-02-30T19:30', 'Start must be a date and time that exists'],
    ['2030-01-05', 'Start must be a date and time'],
    ['10000-01-01T05:29', undefined], // Still 9999 in UTC.
    ['10000-01-01T05:30', 'Start is too far in the future'],
    ['999999-01-01T05:30', 'Start must be a date and time that exists'],
  ])('checks the start %s in India', (startsAt, message) => {
    expect(check({ startsAt }).startsAt).toBe(message);
  });

  it.each([
    ['2029-12-31T19:00', 'Start must be in the future'],
    ['2029-12-31T19:01', undefined],
    ['9999-12-31T18:59', undefined],
    ['9999-12-31T19:00', 'Start is too far in the future'],
    // The clocks go from 2:00 to 3:00 in this night.
    ['2030-03-10T02:30', 'Start must be a date and time that exists'],
    ['2030-03-10T03:00', undefined],
  ])('checks the start %s in New York', (startsAt, message) => {
    vi.stubEnv('TZ', NEW_YORK);

    expect(check({ startsAt }).startsAt).toBe(message);
  });

  describe('while editing', () => {
    const afterTheStart = Date.parse('2030-01-06T00:00:00.000Z');

    it('accepts the old start when it has passed', () => {
      expect(checkEvent(values, afterTheStart, jazzNight)).toEqual({});
      expect(checkEvent({ ...values, name: '' }, afterTheStart, jazzNight)).toEqual({
        name: 'Name is required',
      });
    });

    it('wants another start to be in the future', () => {
      const moved = { ...values, startsAt: '2030-01-05T19:31' };

      expect(checkEvent(moved, afterTheStart, jazzNight)).toEqual({
        startsAt: 'Start must be in the future',
      });
      expect(checkEvent(moved, now, jazzNight)).toEqual({});
    });

    it('does not accept an empty start', () => {
      expect(checkEvent({ ...values, startsAt: '' }, now, jazzNight)).toEqual({
        startsAt: 'Start must be a date and time',
      });
    });
  });
});

describe('toNewEvent', () => {
  it('turns the texts into what the API takes', () => {
    const typed = {
      code: ' jazz-1 ',
      name: ' Jazz Night ',
      venue: ' Town Hall ',
      category: 'CONCERT',
      startsAt: '2030-01-05T19:30',
      price: ' 499.50 ',
      seatsAvailable: ' 120 ',
      description: ' An evening\nof live jazz ',
    };

    expect(toNewEvent(typed)).toEqual({
      code: 'JAZZ-1',
      name: 'Jazz Night',
      venue: 'Town Hall',
      category: 'CONCERT',
      startsAt: '2030-01-05T14:00:00.000Z',
      price: 499.5,
      seatsAvailable: 120,
      description: 'An evening\nof live jazz',
    });
  });

  it('sends no text when the description is empty', () => {
    expect(toNewEvent({ ...values, description: '  ' }).description).toBeNull();
  });

  it.each([
    ['winter', '2030-01-05T09:00', '2030-01-05T14:00:00.000Z'],
    ['summer', '2030-07-05T10:00', '2030-07-05T14:00:00.000Z'],
  ])('sends a start in %s in UTC', (_case, startsAt, isoDate) => {
    vi.stubEnv('TZ', NEW_YORK);

    expect(toNewEvent({ ...values, startsAt }).startsAt).toBe(isoDate);
  });
});

describe('toEventChanges', () => {
  const changesAfter = (changes: Partial<EventFormValues>, event = jazzNight) =>
    toEventChanges({ ...toFormValues(event), ...changes }, event);

  it('is empty when nothing changed', () => {
    expect(changesAfter({})).toEqual({});
  });

  it('is empty when the same values are only written in another way', () => {
    const rewritten = {
      code: ' jazz-1 ',
      name: ' Jazz Night',
      venue: 'Town Hall ',
      price: '499.50',
      seatsAvailable: ' 0120',
      description: '  ',
    };

    expect(changesAfter(rewritten)).toEqual({});
  });

  it.each<[keyof EventFormValues, string, unknown]>([
    ['code', 'jazz-2', 'JAZZ-2'],
    ['name', 'Jazz night', 'Jazz night'],
    ['venue', 'City Hall', 'City Hall'],
    ['category', 'OTHER', 'OTHER'],
    ['startsAt', '2030-01-06T19:30', '2030-01-06T14:00:00.000Z'],
    ['price', '0', 0],
    ['description', 'Live jazz', 'Live jazz'],
  ])('sends only the %s when only that changed', (field, text, value) => {
    expect(changesAfter({ [field]: text })).toEqual({ [field]: value });
  });

  it('sends new seats with the number that the admin last saw', () => {
    expect(changesAfter({ seatsAvailable: '0' })).toEqual({
      seatsAvailable: 0,
      expectedSeatsAvailable: 120,
    });
  });

  it('removes a description that was cleared', () => {
    const event = { ...jazzNight, description: 'Live jazz' };

    expect(changesAfter({ description: ' ' }, event)).toEqual({ description: null });
  });

  it('does not take the line breaks of another system for a change', () => {
    // A textarea always gives back "\n".
    const event = { ...jazzNight, description: 'Live\r\njazz' };

    expect(changesAfter({ description: 'Live\njazz' }, event)).toEqual({});
  });

  it('does not cut off the seconds of the start when nobody changed it', () => {
    const event = { ...jazzNight, startsAt: '2030-01-05T14:00:45.123Z' };

    expect(changesAfter({}, event)).toEqual({});
    expect(changesAfter({ startsAt: '2030-01-05T19:30' }, event)).toEqual({});
    expect(changesAfter({ startsAt: '2030-01-05T19:31' }, event)).toEqual({
      startsAt: '2030-01-05T14:01:00.000Z',
    });
  });

  it('does not move a start in the hour that comes twice when the clocks go back', () => {
    vi.stubEnv('TZ', NEW_YORK);
    const second = { ...jazzNight, startsAt: '2030-11-03T06:30:00.000Z' };

    expect(toFormValues(second).startsAt).toBe('2030-11-03T01:30');
    expect(changesAfter({ name: 'Late Jazz' }, second)).toEqual({ name: 'Late Jazz' });
  });
});
