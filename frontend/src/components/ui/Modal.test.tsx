import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { Modal } from './Modal';

function Example({ onClose = () => undefined }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  const close = () => {
    onClose();
    setOpen(false);
  };
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Modal open={open} title="Book tickets" onClose={close} data-testid="book-modal">
        <input aria-label="Tickets" />
        <button disabled>Not yet</button>
        <button>Confirm</button>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  const open = () => userEvent.click(screen.getByRole('button', { name: 'Open' }));

  it('is not there while closed', () => {
    render(<Example />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is a named dialog that takes the focus when it opens', async () => {
    render(<Example />);
    await open();

    const dialog = screen.getByRole('dialog', { name: 'Book tickets' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-testid', 'book-modal');
    expect(dialog).toHaveFocus();
  });

  it('keeps the focus inside, in both directions', async () => {
    render(<Example />);
    await open();
    const close = screen.getByRole('button', { name: 'Close' });
    const confirm = screen.getByRole('button', { name: 'Confirm' });

    await userEvent.tab({ shift: true });
    expect(confirm).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByLabelText('Tickets')).toHaveFocus();
    await userEvent.tab();
    expect(confirm).toHaveFocus();
  });

  it.each([
    ['Esc', () => userEvent.keyboard('{Escape}')],
    ['the close button', () => userEvent.click(screen.getByRole('button', { name: 'Close' }))],
    ['a click beside it', () => userEvent.click(screen.getByTestId('modal-backdrop'))],
  ])('closes with %s and gives the focus back', async (_description, dismiss) => {
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);
    await open();

    await dismiss();

    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  it('stays open for clicks inside it', async () => {
    render(<Example />);
    await open();

    await userEvent.click(screen.getByRole('heading', { name: 'Book tickets' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('keeps the focus on a field while the page behind it changes', async () => {
    const { rerender } = render(<Modal open title="Edit" onClose={() => 1} children={<input />} />);
    await userEvent.click(screen.getByRole('textbox'));

    rerender(<Modal open title="Edit" onClose={() => 2} children={<input />} />);

    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('stops the page behind it from scrolling', async () => {
    render(<Example />);
    await open();
    expect(document.body.style.overflow).toBe('hidden');

    await userEvent.keyboard('{Escape}');
    expect(document.body.style.overflow).toBe('');
  });
});
