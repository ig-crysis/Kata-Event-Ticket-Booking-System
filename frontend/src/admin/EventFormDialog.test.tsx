import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { TicketEvent } from '../events/event';
import { jazzNight } from '../test/events';
import { mockApi, noAnswer } from '../test/mockApi';
import { errorResponse, jsonResponse } from '../test/sessions';
import { EventFormDialog } from './EventFormDialog';

const CREATE = 'POST /events';
const SAVE = 'PUT /events/e1';
const EVENT = 'GET /events/e1';

type FieldName =
  'code' | 'name' | 'venue' | 'category' | 'starts-at' | 'price' | 'seats' | 'description';

const field = (name: FieldName) => screen.getByTestId(`event-form-${name}`);
const fieldError = (name: FieldName) => screen.queryByTestId(`event-form-${name}-error`);
const submit = () => screen.getByTestId('event-form-submit');

function fill(texts: Partial<Record<FieldName, string>>) {
  for (const [name, value] of Object.entries(texts)) {
    fireEvent.change(field(name as FieldName), { target: { value } });
  }
}

const fillNewEvent = () =>
  fill({
    code: 'jazz-1',
    name: ' Jazz Night ',
    venue: 'Town Hall',
    category: 'CONCERT',
    'starts-at': '2030-01-05T19:30',
    price: '499.50',
    seats: '120',
  });

function renderDialog(event?: TicketEvent) {
  const callbacks = {
    onClose: vi.fn(),
    onSaved: vi.fn(),
    onReloaded: vi.fn(),
    onUncertain: vi.fn(),
  };
  const { rerender } = render(<EventFormDialog event={event} {...callbacks} />);
  return {
    ...callbacks,
    rerenderWith: (newer: TicketEvent) =>
      rerender(<EventFormDialog event={newer} {...callbacks} />),
  };
}

const seatsChanged = () =>
  errorResponse(409, 'SEATS_CHANGED', 'The available seats changed to 118 in the meantime');

const unclearAnswers = [
  ['the connection breaks', noAnswer],
  ['something before the API answers', () => new Response('Bad gateway', { status: 502 })],
  ['the API fails', () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong')],
  ['the answer cannot be read', () => new Response('{', { status: 200 })],
] as const;

describe('EventFormDialog', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Kolkata');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe('to create an event', () => {
    it('starts empty and names the time zone of the start', () => {
      renderDialog();

      expect(screen.getByRole('dialog', { name: 'Create event' })).toBeInTheDocument();
      expect(submit()).toHaveTextContent('Create event');
      expect(field('code')).toHaveValue('');
      expect(field('category')).toHaveValue('');
      expect(field('starts-at')).toHaveAttribute('type', 'datetime-local');
      expect(field('starts-at')).toHaveAccessibleDescription(
        'In your time zone: India Standard Time',
      );
    });

    it('sends the event and passes on the answer', async () => {
      const requests = mockApi({ [CREATE]: () => jsonResponse(201, jazzNight) });
      const { onSaved, onUncertain } = renderDialog();
      fillNewEvent();

      await userEvent.click(submit());

      await waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(jazzNight));
      const { code, name, venue, category, startsAt, price, seatsAvailable } = jazzNight;
      const body = { code, name, venue, category, startsAt, price, seatsAvailable };
      expect(requests).toEqual([{ route: CREATE, body: { ...body, description: null } }]);
      expect(onUncertain).not.toHaveBeenCalled();
    });

    it('shows what is missing and sends nothing', async () => {
      const requests = mockApi({});
      renderDialog();

      await userEvent.click(submit());

      expect(fieldError('code')).toHaveTextContent('Code is required');
      expect(fieldError('category')).toHaveTextContent('Choose a category');
      expect(fieldError('starts-at')).toHaveTextContent('Start must be a date and time');
      expect(fieldError('seats')).toHaveTextContent('Seats must be a whole number of 0 or more');
      expect(fieldError('description')).not.toBeInTheDocument();
      expect(field('code')).toHaveFocus();
      expect(requests).toEqual([]);
    });

    it('refuses a start that has passed', async () => {
      const requests = mockApi({});
      renderDialog();
      fillNewEvent();
      fill({ 'starts-at': '2020-01-05T19:30' });

      await userEvent.click(submit());

      expect(fieldError('starts-at')).toHaveTextContent('Start must be in the future');
      expect(requests).toEqual([]);
    });

    it('shows at the code that another event uses it', async () => {
      const message = 'Another event already uses this code';
      mockApi({ [CREATE]: () => errorResponse(409, 'EVENT_CODE_TAKEN', message) });
      const { onSaved } = renderDialog();
      fillNewEvent();

      await userEvent.click(submit());

      await waitFor(() => expect(fieldError('code')).toHaveTextContent(message));
      expect(field('code')).toHaveFocus();
      expect(field('name')).toHaveValue(' Jazz Night ');
      expect(onSaved).not.toHaveBeenCalled();
    });

    it('shows the errors of the API at their fields', async () => {
      const details = [
        { field: 'startsAt', message: 'Start must be in the future' },
        { field: 'seatsAvailable', message: 'Too many seats' },
        { field: 'description', message: 'Description is too long' },
      ];
      mockApi({
        [CREATE]: () =>
          errorResponse(400, 'VALIDATION_ERROR', 'Some fields are not valid', details),
      });
      renderDialog();
      fillNewEvent();

      await userEvent.click(submit());

      await waitFor(() =>
        expect(fieldError('starts-at')).toHaveTextContent('Start must be in the future'),
      );
      expect(fieldError('seats')).toHaveTextContent('Too many seats');
      expect(fieldError('description')).toHaveTextContent('Description is too long');
      expect(screen.queryByTestId('event-form-error')).not.toBeInTheDocument();
    });

    it('shows another refusal above the form', async () => {
      mockApi({ [CREATE]: () => errorResponse(403, 'FORBIDDEN', 'Only for admins') });
      const { onUncertain } = renderDialog();
      fillNewEvent();

      await userEvent.click(submit());

      expect(await screen.findByTestId('event-form-error')).toHaveTextContent('Only for admins');
      expect(onUncertain).not.toHaveBeenCalled();
    });

    it.each(unclearAnswers)(
      'does not send again when %s, because the event may exist',
      async (_case, answer) => {
        const requests = mockApi({ [CREATE]: answer });
        const { onUncertain, onSaved, onClose } = renderDialog();
        fillNewEvent();

        await userEvent.click(submit());

        const notice = await screen.findByTestId('event-form-uncertain');
        expect(notice).toHaveTextContent('Jazz Night may have been created');
        expect(notice).toHaveRole('alert');
        expect(screen.queryByTestId('event-form')).not.toBeInTheDocument();
        expect(screen.queryByTestId('event-form-submit')).not.toBeInTheDocument();
        expect(onUncertain).toHaveBeenCalledTimes(1);
        expect(onSaved).not.toHaveBeenCalled();
        expect(requests).toHaveLength(1);

        expect(onClose).not.toHaveBeenCalled();
        await userEvent.click(screen.getByTestId('event-form-close'));
        expect(onClose).toHaveBeenCalledTimes(1);
      },
    );

    it('sends once when it is submitted twice', async () => {
      const requests = mockApi({});
      renderDialog();
      fillNewEvent();

      await act(async () => {
        // Inside one act, React does not render between the two events.
        fireEvent.submit(screen.getByTestId('event-form'));
        fireEvent.submit(screen.getByTestId('event-form'));
        await Promise.resolve();
      });
      await userEvent.click(submit());

      expect(requests).toHaveLength(1);
    });

    it('stays open until the answer comes', async () => {
      mockApi({});
      const { onClose } = renderDialog();
      fillNewEvent();

      await userEvent.click(submit());
      await userEvent.keyboard('{Escape}');
      await userEvent.click(screen.getByTestId('modal-close'));
      await userEvent.click(screen.getByTestId('event-form-cancel'));

      expect(submit()).toHaveAttribute('aria-busy', 'true');
      expect(onClose).not.toHaveBeenCalled();
    });

    it('closes with Esc and with both buttons', async () => {
      const { onClose } = renderDialog();

      await userEvent.keyboard('{Escape}');
      await userEvent.click(screen.getByTestId('modal-close'));
      await userEvent.click(screen.getByTestId('event-form-cancel'));

      expect(onClose).toHaveBeenCalledTimes(3);
    });
  });

  describe('to edit an event', () => {
    it('starts with the event', () => {
      renderDialog({ ...jazzNight, description: 'Live jazz' });

      expect(screen.getByRole('dialog', { name: 'Edit Jazz Night' })).toBeInTheDocument();
      expect(submit()).toHaveTextContent('Save changes');
      expect(field('code')).toHaveValue('JAZZ-1');
      expect(field('name')).toHaveValue('Jazz Night');
      expect(field('venue')).toHaveValue('Town Hall');
      expect(field('category')).toHaveValue('CONCERT');
      expect(field('starts-at')).toHaveValue('2030-01-05T19:30');
      expect(field('price')).toHaveValue('499.5');
      expect(field('seats')).toHaveValue('120');
      expect(field('description')).toHaveValue('Live jazz');
    });

    it('sends only what changed and passes on the answer', async () => {
      const saved = { ...jazzNight, name: 'Jazz Evening', seatsAvailable: 100 };
      const requests = mockApi({ [SAVE]: () => jsonResponse(200, saved) });
      const { onSaved, onClose } = renderDialog({ ...jazzNight, description: 'Live jazz' });
      fill({ name: 'Jazz Evening', price: '499.50', seats: '100', description: '' });

      await userEvent.click(submit());

      await waitFor(() => expect(onSaved).toHaveBeenCalledExactlyOnceWith(saved));
      const body = {
        name: 'Jazz Evening',
        seatsAvailable: 100,
        expectedSeatsAvailable: 120,
        description: null,
      };
      expect(requests).toEqual([{ route: SAVE, body }]);
      expect(onClose).not.toHaveBeenCalled(); // The page closes it.
    });

    it('only closes when nothing changed', async () => {
      const requests = mockApi({});
      const { onClose, onSaved } = renderDialog(jazzNight);
      fill({ code: 'jazz-1', price: '499.50' });

      await userEvent.click(submit());

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onSaved).not.toHaveBeenCalled();
      expect(requests).toEqual([]);
    });

    it('can change an event that has started, as long as its start stays', async () => {
      const started = { ...jazzNight, startsAt: '2020-01-05T14:00:00.000Z' };
      const requests = mockApi({});
      renderDialog(started);
      fill({ venue: 'City Hall' });

      await userEvent.click(submit());

      expect(requests).toEqual([{ route: SAVE, body: { venue: 'City Hall' } }]);
    });

    it.each(unclearAnswers)('can be tried again when %s', async (_case, answer) => {
      mockApi({ [SAVE]: answer });
      const { onReloaded, onUncertain } = renderDialog(jazzNight);
      fill({ seats: '100' });
      await userEvent.click(submit());
      expect(await screen.findByTestId('event-form-error')).not.toBeEmptyDOMElement();

      const requests = mockApi({ [SAVE]: () => jsonResponse(200, jazzNight) });
      await userEvent.click(submit());

      // Only an API that still has the old number takes the new one.
      const body = { seatsAvailable: 100, expectedSeatsAvailable: 120 };
      expect(requests).toEqual([{ route: SAVE, body }]);
      expect(onReloaded).not.toHaveBeenCalled();
      expect(onUncertain).not.toHaveBeenCalled();
    });

    describe('when seats were booked meanwhile', () => {
      const latest = { ...jazzNight, venue: 'City Hall', seatsAvailable: 118 };

      async function saveWithOldSeats(reload: () => Response | Promise<Response>) {
        const requests = mockApi({ [SAVE]: seatsChanged, [EVENT]: reload });
        const dialog = renderDialog(jazzNight);
        fill({ name: 'Jazz Evening', seats: '100' });
        await userEvent.click(submit());
        return { ...dialog, requests };
      }

      it('shows the new number, keeps what was typed and saves with the next try', async () => {
        const { onReloaded, onSaved, requests } = await saveWithOldSeats(() =>
          jsonResponse(200, latest),
        );

        await waitFor(() => expect(fieldError('seats')).toHaveTextContent('changed to 118'));
        expect(field('seats')).toHaveAccessibleDescription(/^Available now: 118 /);
        expect(field('seats')).toHaveFocus();
        expect(field('seats')).toHaveValue('100');
        expect(field('name')).toHaveValue('Jazz Evening');
        expect(requests.map(({ route }) => route)).toEqual([SAVE, EVENT]);
        expect(onReloaded).toHaveBeenCalledExactlyOnceWith(latest);
        expect(onSaved).not.toHaveBeenCalled();

        const nextRequests = mockApi({ [SAVE]: () => jsonResponse(200, latest) });
        await userEvent.click(submit());

        const body = { name: 'Jazz Evening', seatsAvailable: 100, expectedSeatsAvailable: 118 };
        expect(nextRequests).toEqual([{ route: SAVE, body }]);
        await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
      });

      it('compares the seats with the new number from then on', async () => {
        await saveWithOldSeats(() => jsonResponse(200, latest));
        await waitFor(() => expect(fieldError('seats')).toBeInTheDocument());

        const requests = mockApi({ [SAVE]: () => errorResponse(403, 'FORBIDDEN', 'No') });
        fill({ seats: '118' });
        await userEvent.click(submit());
        await screen.findByTestId('event-form-error');
        fill({ seats: '120' });
        await userEvent.click(submit());

        expect(requests.map(({ body }) => body)).toEqual([
          { name: 'Jazz Evening' },
          { name: 'Jazz Evening', seatsAvailable: 120, expectedSeatsAvailable: 118 },
        ]);
      });

      it('keeps the old number when the event cannot be loaded', async () => {
        const { onReloaded } = await saveWithOldSeats(() =>
          errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong'),
        );
        await waitFor(() => expect(fieldError('seats')).toHaveTextContent('changed to 118'));
        expect(field('seats')).not.toHaveAccessibleDescription(/Available now/);
        expect(onReloaded).not.toHaveBeenCalled();

        const requests = mockApi({});
        await userEvent.click(submit());

        expect(requests[0]?.body).toMatchObject({ expectedSeatsAvailable: 120 });
      });

      it('stays busy until the event is loaded', async () => {
        const { onClose, requests } = await saveWithOldSeats(() => new Promise(() => undefined));
        await waitFor(() => expect(requests).toHaveLength(2));

        await userEvent.click(submit());
        await userEvent.keyboard('{Escape}');

        expect(submit()).toHaveAttribute('aria-busy', 'true');
        expect(requests).toHaveLength(2);
        expect(onClose).not.toHaveBeenCalled();
      });
    });

    it('ignores a newer event from the page, so old seats cannot look like new ones', async () => {
      const requests = mockApi({});
      const { rerenderWith } = renderDialog(jazzNight);
      fill({ name: 'Jazz Evening', seats: '100' });

      rerenderWith({ ...jazzNight, venue: 'City Hall', seatsAvailable: 90 });

      expect(field('name')).toHaveValue('Jazz Evening');
      expect(field('venue')).toHaveValue('Town Hall');
      expect(field('seats')).toHaveValue('100');
      await userEvent.click(submit());
      expect(requests[0]?.body).toEqual({
        name: 'Jazz Evening',
        seatsAvailable: 100,
        expectedSeatsAvailable: 120,
      });
    });
  });
});
