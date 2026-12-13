import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';
import { api } from '../lib/api';
import { formatDateTime, ticketCount } from '../lib/format';
import type { Booking, MyBooking } from './booking';

interface CancelDialogProps {
  booking: MyBooking;
  /** False when the booking was cancelled or the event started while the dialog is open. */
  canCancel: boolean;
  onClose: () => void;
  onCancelled: (booking: Booking) => void;
  /** Called after every error, because the booking has probably changed then. */
  onFailed: () => void;
}

export function CancelDialog(props: CancelDialogProps) {
  const { booking, canCancel, onClose, onCancelled, onFailed } = props;
  const { event, tickets } = booking;

  const { form, formError, isSending } = useForm({
    initialValues: {},
    validate: () => ({}),
    send: async () => {
      try {
        onCancelled(await api.post<Booking>(`/bookings/${booking.id}/cancel`));
      } catch (error) {
        // Trying again is safe even without an answer: the API cancels a booking only once.
        onFailed();
        throw error;
      }
    },
  });

  const close = () => {
    if (!isSending) onClose(); // Otherwise nobody would see whether it worked.
  };

  return (
    <Modal open title="Cancel this booking?" data-testid="cancel-dialog" onClose={close}>
      <form {...form} className="grid gap-5">
        <FormError data-testid="cancel-error">{formError}</FormError>
        <p className="wrap-anywhere">
          You have {ticketCount(tickets)} for <strong>{event.name}</strong> on{' '}
          {formatDateTime(event.startsAt)}. After you cancel, other people can book these seats.
        </p>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" data-testid="cancel-keep" onClick={close}>
            Keep booking
          </Button>
          <Button
            type="submit"
            variant="danger"
            loading={isSending}
            disabled={!canCancel}
            data-testid="cancel-confirm"
          >
            Cancel booking
          </Button>
        </div>
      </form>
    </Modal>
  );
}
