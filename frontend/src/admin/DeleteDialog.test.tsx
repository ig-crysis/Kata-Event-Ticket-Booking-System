import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { jazzNight } from '../test/events';
import { mockApi, noAnswer } from '../test/mockApi';
import { errorResponse } from '../test/sessions';
import { DeleteDialog } from './DeleteDialog';

const DELETE = 'DELETE /events/e1';

const onClose = vi.fn<() => void>();
const onDeleted = vi.fn<() => void>();

const deleted = () => new Response(null, { status: 204 });

const open = () =>
  render(<DeleteDialog event={jazzNight} onClose={onClose} onDeleted={onDeleted} />);

const dialog = () => screen.getByRole('dialog', { name: 'Delete this event?' });
const confirm = () => screen.getByTestId('delete-confirm');
const keep = () => screen.getByTestId('delete-keep');

describe('DeleteDialog', () => {
  beforeEach(() => {
    onClose.mockReset();
    onDeleted.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('says which event is deleted and what that means', () => {
    vi.stubEnv('TZ', 'Asia/Kolkata');
    open();

    expect(dialog()).toHaveTextContent('Jazz Night');
    expect(dialog()).toHaveTextContent('Sat, Jan 5, 2030, 7:30 PM');
    expect(dialog()).toHaveTextContent('cannot be undone');
    expect(dialog()).toHaveTextContent('cancelled bookings of this event are deleted too');
    expect(confirm()).toHaveAccessibleName('Delete event');
  });

  it('keeps the event if that is the answer', async () => {
    const requests = mockApi({});
    open();

    await userEvent.click(screen.getByRole('button', { name: 'Keep event' }));
    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(requests).toEqual([]);
  });

  it('deletes the event', async () => {
    const requests = mockApi({ [DELETE]: deleted });
    open();

    await userEvent.click(confirm());

    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(requests.map(({ route }) => route)).toEqual([DELETE]);
  });

  it('is done too when the event is already gone', async () => {
    mockApi({ [DELETE]: () => errorResponse(404, 'NOT_FOUND', 'Event not found') });
    open();

    await userEvent.click(confirm());

    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('delete-error')).not.toBeInTheDocument();
  });

  it('says why an event with bookings stays, and cannot be tried again', async () => {
    const message = 'This event has confirmed bookings, so it cannot be deleted';
    mockApi({ [DELETE]: () => errorResponse(409, 'EVENT_HAS_BOOKINGS', message) });
    open();

    await userEvent.click(confirm());

    expect(await screen.findByTestId('delete-error')).toHaveTextContent(message);
    await waitFor(() => expect(confirm()).not.toHaveAttribute('aria-busy'));
    expect(confirm()).toBeDisabled();
    expect(onDeleted).not.toHaveBeenCalled();

    await userEvent.click(keep());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['there is no answer', noAnswer, 'The server cannot be reached'],
    [
      'the API fails',
      () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong'),
      'Something went wrong',
    ],
    // Only the API can say that the event is gone.
    [
      'something before the API answers',
      () => new Response('Not found', { status: 404 }),
      'Something went wrong. Please try again.',
    ],
  ])('can be tried again when %s', async (_case, failure, message) => {
    let answer: () => Response | Promise<Response> = failure;
    mockApi({ [DELETE]: () => answer() });
    open();

    await userEvent.click(confirm());
    expect(await screen.findByTestId('delete-error')).toHaveTextContent(message);
    expect(onDeleted).not.toHaveBeenCalled();

    answer = deleted;
    await userEvent.click(confirm());
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
  });

  it('sends once on a double click, and stays open until the answer comes', async () => {
    const requests = mockApi({});
    open();

    await userEvent.dblClick(confirm());
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByTestId('modal-close'));
    await userEvent.click(keep());

    expect(requests).toHaveLength(1);
    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(onClose).not.toHaveBeenCalled();
  });
});
