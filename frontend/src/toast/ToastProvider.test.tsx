import { act, fireEvent, render, screen } from '@testing-library/react';

import { ToastProvider } from './ToastProvider';
import { useToast } from './toastContext';

function Buttons() {
  const showToast = useToast();
  return (
    <>
      <button onClick={() => showToast('Tickets booked', 'success')}>Succeed</button>
      <button onClick={() => showToast('Something broke', 'error')}>Fail</button>
    </>
  );
}

describe('ToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    render(<ToastProvider children={<Buttons />} />);
  });
  afterEach(() => vi.useRealTimers());

  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('announces a message politely and an error at once', () => {
    press('Succeed');
    press('Fail');

    expect(screen.getByRole('status')).toHaveTextContent('Tickets booked');
    expect(screen.getByRole('alert')).toHaveTextContent('Something broke');
    expect(screen.getByTestId('toast-success')).toBeInTheDocument();
    expect(screen.getByTestId('toast-error')).toBeInTheDocument();
  });

  it('removes a message after 5 seconds and an error after 10', () => {
    press('Succeed');
    press('Fail');

    wait(4999);
    expect(screen.getByRole('status')).toBeInTheDocument();
    wait(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    wait(5000);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('can be dismissed', () => {
    press('Fail');
    press('Dismiss');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the same message once, and restarts its time', () => {
    press('Succeed');
    wait(4000);
    press('Succeed');
    wait(4000);

    expect(screen.getAllByRole('status')).toHaveLength(1);
    wait(1000);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

it('useToast explains what is missing without a provider', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);

  expect(() => render(<Buttons />)).toThrow('useToast needs a ToastProvider around it');
});
