import { useState } from 'react';

import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import type { TicketEvent } from '../events/event';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';
import { api } from '../lib/api';
import { ApiError } from '../lib/apiError';
import { formatDateTime } from '../lib/format';

interface DeleteDialogProps {
  event: TicketEvent;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteDialog({ event, onClose, onDeleted }: DeleteDialogProps) {
  const [hasBookings, setHasBookings] = useState(false);

  const { form, formError, isSending } = useForm({
    initialValues: {},
    validate: () => ({}),
    send: async () => {
      try {
        await api.delete(`/events/${event.id}`);
      } catch (error) {
        const code = error instanceof ApiError ? error.code : undefined;
        if (code === 'EVENT_HAS_BOOKINGS') setHasBookings(true);
        // An event that is already gone is fine, so trying again is safe even without an answer.
        if (code !== 'NOT_FOUND') throw error;
      }
      onDeleted();
    },
  });

  const close = () => {
    if (!isSending) onClose(); // Otherwise nobody would see whether it worked.
  };

  return (
    <Modal open title="Delete this event?" data-testid="delete-dialog" onClose={close}>
      <form {...form} className="grid gap-5">
        <FormError data-testid="delete-error">{formError}</FormError>
        <p className="wrap-anywhere">
          <strong>{event.name}</strong> on {formatDateTime(event.startsAt)} will be deleted. This
          cannot be undone, and cancelled bookings of this event are deleted too.
        </p>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" data-testid="delete-keep" onClick={close}>
            Keep event
          </Button>
          <Button
            type="submit"
            variant="danger"
            loading={isSending}
            disabled={hasBookings}
            data-testid="delete-confirm"
          >
            Delete event
          </Button>
        </div>
      </form>
    </Modal>
  );
}
