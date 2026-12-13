import { act, fireEvent, render, screen } from '@testing-library/react';

import { ApiError } from '../lib/apiError';
import { useForm } from './useForm';

const send = vi.fn<(values: { tickets: string }) => Promise<void>>();

function ExampleForm() {
  const { form, formError } = useForm({
    initialValues: { tickets: '2' },
    validate: () => ({}),
    send,
  });
  return (
    <form {...form} data-testid="form">
      {formError}
    </form>
  );
}

const submitTwiceAtOnce = () =>
  act(async () => {
    // Inside one act, React does not render between the two events.
    fireEvent.submit(screen.getByTestId('form'));
    fireEvent.submit(screen.getByTestId('form'));
    await Promise.resolve();
  });

describe('useForm', () => {
  beforeEach(() => {
    send.mockReset();
  });

  it('sends once when the form is submitted twice in the same instant', async () => {
    send.mockReturnValue(new Promise(() => undefined));
    render(<ExampleForm />);

    await submitTwiceAtOnce();

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('can send again after a failure', async () => {
    send.mockRejectedValue(new ApiError('Sold out', { status: 409, code: 'SOLD_OUT' }));
    render(<ExampleForm />);
    await submitTwiceAtOnce();
    await screen.findByText('Sold out');
    send.mockClear();

    await submitTwiceAtOnce();

    expect(send).toHaveBeenCalledTimes(1);
  });
});
