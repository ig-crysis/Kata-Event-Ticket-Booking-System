import { jazzNight } from '../test/events';
import { readSorting, sortEvents } from './sorting';

const late = { ...jazzNight, code: 'LATE', startsAt: '2030-03-01T00:00:00.000Z', price: 100 };
const early = { ...jazzNight, code: 'EARLY', startsAt: '2030-01-01T00:00:00.000Z', price: 99.5 };
const middle = { ...jazzNight, code: 'MIDDLE', startsAt: '2030-02-01T00:00:00.000Z', price: 100 };
const events = [late, early, middle];

it.each([
  ['', 'date'],
  ['sort=price', 'price'],
  ['sort=price-desc', 'price-desc'],
  ['sort=name', 'date'],
])('"%s" in the web address means %s', (search, sorting) => {
  expect(readSorting(new URLSearchParams(search))).toBe(sorting);
});

it.each([
  ['date', ['EARLY', 'MIDDLE', 'LATE']],
  ['price', ['EARLY', 'MIDDLE', 'LATE']],
  ['price-desc', ['MIDDLE', 'LATE', 'EARLY']],
] as const)('sorts by %s, and equal prices by date', (sorting, codes) => {
  expect(sortEvents(events, sorting).map(({ code }) => code)).toEqual(codes);
  expect(events[0]).toBe(late); // The given list stays as it is.
});
