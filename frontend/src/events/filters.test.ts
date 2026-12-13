import {
  checkFilters,
  countFilters,
  type EventFilters,
  NO_FILTERS,
  readFilters,
  toSearchQuery,
  writeFilters,
} from './filters';

const filters = (changes: Partial<EventFilters>): EventFilters => ({ ...NO_FILTERS, ...changes });
const read = (search: string) => readFilters(new URLSearchParams(search));

const ALL = filters({
  q: 'jazz & blues',
  category: 'CONCERT',
  venue: 'Town Hall',
  from: '2030-01-05',
  to: '2030-01-31',
  minPrice: '0',
  maxPrice: '499.50',
});

describe('filters in the web address', () => {
  it('come back the same', () => {
    expect(readFilters(writeFilters(new URLSearchParams(), ALL))).toEqual(ALL);
  });

  it('leave out what is not used, and keep other parameters', () => {
    const params = writeFilters(new URLSearchParams('sort=price&venue=Arena&q=old'), {
      ...NO_FILTERS,
      q: 'jazz',
    });

    expect(params.toString()).toBe('sort=price&q=jazz');
  });

  it.each([
    ['nothing', ''],
    ['an unknown category', 'category=CIRCUS'],
    ['a day that does not exist', 'from=2030-02-30'],
    ['something that is no day', 'to=tomorrow'],
    ['a price that is no number', 'minPrice=cheap&maxPrice=1e3'],
    ['a negative price', 'minPrice=-5'],
    ['days in the wrong order', 'from=2030-02-01&to=2030-01-01'],
    ['prices in the wrong order', 'minPrice=500&maxPrice=100'],
  ])('ignore %s', (_description, search) => {
    expect(read(search)).toEqual(NO_FILTERS);
  });

  it('keep the rest when one filter is wrong', () => {
    expect(read('q=jazz&category=CIRCUS')).toEqual(filters({ q: 'jazz' }));
  });
});

describe('checkFilters', () => {
  it('accepts no filters, all filters and equal limits', () => {
    expect(checkFilters(NO_FILTERS)).toEqual({});
    expect(checkFilters(ALL)).toEqual({});
    expect(
      checkFilters(
        filters({ from: '2030-01-05', to: '2030-01-05', minPrice: '100', maxPrice: '100.00' }),
      ),
    ).toEqual({});
  });

  it('compares prices as numbers, not as text', () => {
    expect(checkFilters(filters({ minPrice: '90', maxPrice: '100' }))).toEqual({});
  });

  it('explains limits in the wrong order', () => {
    expect(
      checkFilters(
        filters({ from: '2030-02-01', to: '2030-01-31', minPrice: '100.01', maxPrice: '100' }),
      ),
    ).toEqual({
      to: 'This day is before the first one',
      maxPrice: 'This is below the lowest price',
    });
  });

  it.each(['-1', '1e3', 'abc'])('refuses the price %s', (price) => {
    expect(checkFilters(filters({ minPrice: price }))).toEqual({
      minPrice: 'Enter a number of 0 or more',
    });
  });
});

describe('toSearchQuery', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is empty without filters, also when a text is only spaces', () => {
    expect(toSearchQuery(filters({ q: '  ' }))).toEqual({});
  });

  it('passes the other filters on as they are', () => {
    expect(toSearchQuery({ ...ALL, from: '', to: '' })).toEqual({
      q: 'jazz & blues',
      category: 'CONCERT',
      venue: 'Town Hall',
      minPrice: '0',
      maxPrice: '499.50',
    });
  });

  it.each([
    ['Asia/Kolkata', '2030-01-05', '2030-01-04T18:30:00.000Z', '2030-01-05T18:29:59.999Z'],
    ['America/New_York', '2030-01-05', '2030-01-05T05:00:00.000Z', '2030-01-06T04:59:59.999Z'],
    // The clocks go forward, so this day has only 23 hours.
    ['America/New_York', '2030-03-10', '2030-03-10T05:00:00.000Z', '2030-03-11T03:59:59.999Z'],
    // Midnight does not exist on this day.
    ['Africa/Cairo', '2030-04-26', '2030-04-25T22:00:00.000Z', '2030-04-26T20:59:59.999Z'],
  ])('sends the whole day of somebody in %s (%s)', (timeZone, day, from, to) => {
    vi.stubEnv('TZ', timeZone);

    expect(toSearchQuery(filters({ from: day, to: day }))).toEqual({ from, to });
  });
});

describe('countFilters', () => {
  it('counts what is in use', () => {
    expect(countFilters(NO_FILTERS)).toBe(0);
    expect(countFilters(filters({ q: ' ', category: 'SPORTS', minPrice: '0' }))).toBe(2);
  });
});
