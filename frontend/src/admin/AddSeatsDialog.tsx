import type { TicketEvent } from '../events/event';

interface AddSeatsDialogProps {
  event: TicketEvent;
  onClose: () => void;
  onSaved: (event: TicketEvent) => void;
  /** Called with the newer state of the event when adding seats got no clear answer. */
  onReloaded: (event: TicketEvent) => void;
}

export function AddSeatsDialog(_props: AddSeatsDialogProps) {
  return null;
}
