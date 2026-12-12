import { X } from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = ':is(a[href], button, input, select, textarea, [tabindex="0"]):not(:disabled)';

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  'data-testid'?: string;
}

/** A dialog in front of the page. It keeps the focus inside and gives it back when it closes. */
export function Modal({ open, ...rest }: ModalProps) {
  return open ? createPortal(<OpenModal {...rest} />, document.body) : null;
}

function OpenModal({ title, onClose, children, 'data-testid': testId }: Omit<ModalProps, 'open'>) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  const keepFocusInside = (event: KeyboardEvent) => {
    const dialog = dialogRef.current;
    const focusable = dialog?.querySelectorAll<HTMLElement>(FOCUSABLE);
    const first = focusable?.[0]; // At least the close button.
    const last = focusable?.[focusable.length - 1];
    const current = document.activeElement;
    const isOutside = !dialog?.contains(current);

    if (event.shiftKey && (current === first || current === dialog || isOutside)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && (current === last || isOutside)) {
      event.preventDefault();
      first?.focus();
    }
  };

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
    if (event.key === 'Tab') keepFocusInside(event);
  });

  useEffect(() => {
    const focusedBefore = document.activeElement;
    const onKeyDown = (event: KeyboardEvent) => handleKey(event);
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      if (focusedBefore instanceof HTMLElement) focusedBefore.focus();
    };
  }, []);

  return (
    <div
      data-testid="modal-backdrop"
      className="fixed inset-0 z-40 grid items-end overflow-y-auto bg-ink/60 sm:place-items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault(); // Otherwise the click takes the focus that is given back.
        onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid={testId}
        className="w-full rounded-t-sheet bg-sheet p-6 shadow-float outline-none sm:max-w-lg sm:rounded-sheet"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-3xl leading-none">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            data-testid="modal-close"
            className="-m-2 grid size-11 shrink-0 place-items-center rounded-control hover:bg-paper"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
