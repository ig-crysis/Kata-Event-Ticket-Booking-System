import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { jazzNight } from '../test/events';
import { categoryNames, eventCategories, type TicketEvent } from './event';
import { EventCard } from './EventCard';
import { eventState, reasonNotToBook } from './eventState';

const START = Date.parse(jazzNight.startsAt);
const HOUR_MS = 60 * 60 * 1000;

describe('eventState', () => {
  it.each([
    [11, START - 1, 'available'],
    [10, START - 1, 'fewSeats'],
    [1, START - 1, 'fewSeats'],
    [0, START - 1, 'soldOut'],
    [11, START, 'started'],
    [5, START + HOUR_MS, 'started'],
    [0, START, 'started'],
  ] as const)('with %i seats at %i is %s', (seatsAvailable, now, state) => {
    expect(eventState({ ...jazzNight, seatsAvailable }, now)).toBe(state);
  });
});

describe('reasonNotToBook', () => {
  it.each([
    [1, START - 1, null],
    [0, START - 1, 'This event is sold out'],
    [1, START, 'This event has already started'],
    [0, START, 'This event has already started'],
  ])('with %i seats at %i is %s', (seatsAvailable, now, reason) => {
    expect(reasonNotToBook({ ...jazzNight, seatsAvailable }, now)).toBe(reason);
  });
});

describe('EventCard', () => {
  const onBook = vi.fn();
  beforeEach(() => {
    onBook.mockReset();
  });

  const show = (changes: Partial<TicketEvent> = {}, now = START - HOUR_MS) => {
    render(<EventCard event={{ ...jazzNight, ...changes }} now={now} onBook={onBook} />);
    return screen.getByTestId(`event-card-${jazzNight.code}`);
  };

  afterEach(() => vi.unstubAllEnvs());

  it('shows what somebody needs to choose an event', () => {
    const card = show();

    expect(within(card).getByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(card).toHaveTextContent('JAZZ-1');
    expect(card).toHaveTextContent('Town Hall');
    expect(within(card).getByTestId('event-category')).toHaveTextContent('Concert');
    expect(within(card).getByTestId('event-price')).toHaveTextContent('₹499.50');
    expect(within(card).getByTestId('event-seats')).toHaveTextContent('120 seats left');
    expect(within(card).queryByTestId('event-state')).not.toBeInTheDocument();
  });

  it.each([
    ['Asia/Kolkata', '5 Jan 2030', '7:30'],
    ['Pacific/Auckland', '6 Jan 2030', '3:00'],
  ])('shows the local date and time in %s', (timeZone, date, time) => {
    vi.stubEnv('TZ', timeZone);
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-AU');

    const start = within(show()).getByTestId('event-date');

    expect(start).toHaveTextContent(date);
    expect(start).toHaveTextContent(time);
    expect(start).toHaveAttribute('datetime', jazzNight.startsAt);
  });

  it('writes the date in the language of the browser', () => {
    vi.stubEnv('TZ', 'Europe/Berlin');
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('de-DE');

    expect(within(show()).getByTestId('event-date')).toHaveTextContent('5. Jan. 2030');
  });

  it.each([
    [0, 'Free'],
    [1200, '₹1,200'],
    [0.5, '₹0.50'],
  ])('shows the price %d as %s', (price, text) => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-IN');

    expect(within(show({ price })).getByTestId('event-price')).toHaveTextContent(
      new RegExp(`^${text}$`),
    );
  });

  it.each([
    [10, 'Few seats left', '10 seats left'],
    [1, 'Few seats left', '1 seat left'],
    [0, 'Sold out', 'No seats left'],
  ])('with %i seats it says "%s"', (seatsAvailable, badge, seats) => {
    const card = show({ seatsAvailable });

    expect(within(card).getByTestId('event-state')).toHaveTextContent(badge);
    expect(within(card).getByTestId('event-seats')).toHaveTextContent(seats);
  });

  it('says "Started" from the first moment of the event', () => {
    expect(within(show({}, START)).getByTestId('event-state')).toHaveTextContent('Started');
  });

  it('has a button to book', async () => {
    const button = within(show()).getByRole('button', { name: 'Book Jazz Night' });

    await userEvent.click(button);

    expect(onBook).toHaveBeenCalledExactlyOnceWith(jazzNight);
  });

  it.each([
    ['sold out', { seatsAvailable: 0 }, START - 1, 'This event is sold out', 'Sold out'],
    ['started', {}, START, 'This event has already started', 'Started'],
  ])(
    'turns the button off when it is %s, and says why',
    async (_case, changes, now, why, badge) => {
      const button = within(show(changes, now)).getByTestId('book-button');

      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('title', why);
      expect(button).toHaveAccessibleDescription(badge);

      await userEvent.click(button);
      expect(onBook).not.toHaveBeenCalled();
    },
  );

  it('gives every category its own name and colour', () => {
    const looks = eventCategories.map((category) => {
      const { unmount } = render(
        <EventCard event={{ ...jazzNight, category }} now={0} onBook={onBook} />,
      );
      const badge = screen.getByTestId('event-category');
      expect(badge).toHaveTextContent(categoryNames[category]);
      const { className } = badge;
      unmount();
      return className;
    });

    expect(new Set(looks).size).toBe(eventCategories.length);
  });
});
