import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { TicketEvent } from '../events/event';
import { jazzNight } from '../test/events';
import { mockApi, noAnswer } from '../test/mockApi';
import { errorResponse, jsonResponse } from '../test/sessions';
import { AddSeatsDialog } from './AddSeatsDialog';

const ADD = 'POST /events/e1/add-seats';
const EVENT = 'GET /events/e1';

const onClose = vi.fn<() => void>();
const onSaved = vi.fn<(event: TicketEvent) => void>();
const onReloaded = vi.fn<(event: TicketEvent) => void>();

const withSeats = (seatsAvailable: number): TicketEvent => ({ ...jazzNight, seatsAvailable });
const answerWith = (event: TicketEvent) => () => jsonResponse(200, event);
const serverError = () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong');

const dialogFor = (event: TicketEvent) => (
  <AddSeatsDialog event={event} onClose={onClose} onSaved={onSaved} onReloaded={onReloaded} />
);

const dialog = () => screen.getByRole('dialog', { name: 'Add seats to Jazz Night' });
const seats = () => screen.getByTestId('add-seats-input');
const submit = () => screen.getByTestId('add-seats-submit');
const uncertain = () => screen.findByTestId('add-seats-uncertain');

async function addSeats(value: string) {
  await userEvent.clear(seats());
  if (value) await userEvent.type(seats(), value);
  await userEvent.click(submit());
}

describe('AddSeatsDialog', () => {
  beforeEach(() => {
    onClose.mockReset();
    onSaved.mockReset();
    onReloaded.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows how many seats there are now', () => {
    render(dialogFor(jazzNight));

    expect(dialog()).toHaveTextContent('120 seats');
    expect(screen.getByLabelText('Seats to add')).toBe(seats());
  });

  it('adds the seats and hands over the updated event', async () => {
    const requests = mockApi({ [ADD]: answerWith(withSeats(150)) });
    render(dialogFor(jazzNight));

    await addSeats('30');

    await waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(withSeats(150)));
    expect(requests).toEqual([{ route: ADD, body: { seats: 30 } }]);
    expect(onReloaded).not.toHaveBeenCalled();
  });

  it.each([
    ['', 'Seats must be a whole number of 1 or more'],
    ['0', 'Seats must be a whole number of 1 or more'],
    ['-5', 'Seats must be a whole number of 1 or more'],
    ['1.5', 'Seats must be a whole number of 1 or more'],
    ['2147483648', 'Too many seats'],
  ])('does not send "%s" seats', async (value, message) => {
    const requests = mockApi({});
    render(dialogFor(jazzNight));

    await addSeats(value);

    expect(screen.getByTestId('add-seats-input-error')).toHaveTextContent(message);
    expect(seats()).toHaveFocus();
    expect(requests).toEqual([]);
  });

  it('sends the largest number that the API takes', async () => {
    const requests = mockApi({});
    render(dialogFor(withSeats(0)));

    await addSeats('2147483647');

    expect(requests).toEqual([{ route: ADD, body: { seats: 2147483647 } }]);
  });

  it('shows why it was refused, and can be tried again', async () => {
    const tooMany = 'An event can have at most 2147483647 available seats';
    let answer = () => errorResponse(409, 'TOO_MANY_SEATS', tooMany);
    mockApi({ [ADD]: () => answer() });
    render(dialogFor(jazzNight));

    await addSeats('2147483647');
    expect(await screen.findByTestId('add-seats-error')).toHaveTextContent(tooMany);
    expect(onSaved).not.toHaveBeenCalled();

    answer = answerWith(withSeats(150));
    await addSeats('30');

    await waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(withSeats(150)));
    expect(screen.queryByTestId('add-seats-error')).not.toBeInTheDocument();
  });

  it('shows what the API says about the field at the field', async () => {
    const details = [{ field: 'seats', message: 'Too many seats' }];
    mockApi({
      [ADD]: () => errorResponse(400, 'VALIDATION_ERROR', 'Some fields are not valid', details),
    });
    render(dialogFor(jazzNight));

    await addSeats('30');

    expect(await screen.findByTestId('add-seats-input-error')).toHaveTextContent('Too many seats');
    expect(seats()).toHaveFocus();
  });

  it('sends once on a double click, and stays open until the answer comes', async () => {
    const requests = mockApi({});
    render(dialogFor(jazzNight));
    await userEvent.type(seats(), '30');

    await userEvent.dblClick(submit());
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByTestId('modal-close'));
    await userEvent.click(screen.getByTestId('add-seats-cancel'));

    expect(requests).toHaveLength(1);
    expect(submit()).toHaveAttribute('aria-busy', 'true');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes without adding seats', async () => {
    const requests = mockApi({});
    render(dialogFor(jazzNight));

    await userEvent.click(screen.getByTestId('add-seats-cancel'));
    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(requests).toEqual([]);
  });

  describe('without a clear answer', () => {
    it.each([
      ['the connection breaks', noAnswer],
      ['something before the API answers', () => new Response('Bad gateway', { status: 502 })],
      ['the API fails', serverError],
      ['the answer cannot be read', () => new Response('{', { status: 200 })],
    ])('does not send again when %s, and compares the seats', async (_case, answer) => {
      const requests = mockApi({ [ADD]: answer, [EVENT]: answerWith(withSeats(150)) });
      render(dialogFor(jazzNight));

      await addSeats('30');

      expect(await uncertain()).toHaveTextContent('30 seats may have been added');
      await waitFor(() => expect(onReloaded).toHaveBeenCalledExactlyOnceWith(withSeats(150)));
      expect(await uncertain()).toHaveTextContent('There were 120 seats. Now there are 150.');
      expect(screen.queryByTestId('add-seats-input')).not.toBeInTheDocument();
      expect(screen.queryByTestId('add-seats-submit')).not.toBeInTheDocument();
      expect(screen.queryByTestId('add-seats-cancel')).not.toBeInTheDocument();
      expect(requests.map(({ route }) => route)).toEqual([ADD, EVENT]);
      expect(onSaved).not.toHaveBeenCalled();

      await userEvent.click(screen.getByTestId('add-seats-close'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('keeps the number from before when the page passes the newer event', async () => {
      mockApi({ [ADD]: noAnswer, [EVENT]: answerWith(withSeats(2)) });
      const { rerender } = render(dialogFor(withSeats(1)));
      onReloaded.mockImplementation((event) => rerender(dialogFor(event)));

      await addSeats('1');

      await waitFor(() => expect(onReloaded).toHaveBeenCalled());
      expect(await uncertain()).toHaveTextContent('1 seat may have been added');
      expect(await uncertain()).toHaveTextContent('There was 1 seat. Now there are 2.');
    });

    it('says that the number is loading, and can be closed meanwhile', async () => {
      mockApi({ [ADD]: noAnswer });
      render(dialogFor(jazzNight));

      await addSeats('30');

      expect(await uncertain()).toHaveTextContent('Loading the number of seats');
      await userEvent.click(screen.getByTestId('add-seats-close'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('passes on the newer event also when the dialog was closed before it came', async () => {
      let answer: (response: Response) => void = () => undefined;
      const loading = new Promise<Response>((resolve) => {
        answer = resolve;
      });
      mockApi({ [ADD]: noAnswer, [EVENT]: () => loading });
      const { unmount } = render(dialogFor(jazzNight));
      await addSeats('30');
      await uncertain();

      unmount();
      answer(jsonResponse(200, withSeats(150)));

      await waitFor(() => expect(onReloaded).toHaveBeenCalledExactlyOnceWith(withSeats(150)));
    });

    it('says what to do when the number cannot be loaded either', async () => {
      mockApi({ [ADD]: serverError, [EVENT]: serverError });
      render(dialogFor(jazzNight));

      await addSeats('30');

      await waitFor(async () =>
        expect(await uncertain()).toHaveTextContent(
          'The number of seats could not be loaded. Check the table before you try again.',
        ),
      );
      expect(await uncertain()).toHaveTextContent('There were 120 seats');
      expect(onReloaded).not.toHaveBeenCalled();
      expect(screen.getByTestId('add-seats-close')).toBeEnabled();
    });
  });
});
