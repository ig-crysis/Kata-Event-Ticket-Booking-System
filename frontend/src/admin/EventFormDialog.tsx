import type { TicketEvent } from '../events/event';

interface EventFormDialogProps {
  /** The event to edit. Without it, the form creates a new one. */
  event?: TicketEvent;
  onClose: () => void;
  onSaved: (event: TicketEvent) => void;
  /** Called with the newest state of the event when its seats changed while the form was open. */
  onReloaded: (event: TicketEvent) => void;
  /** Creating got no clear answer, so nobody knows whether the event exists now. */
  onUncertain: () => void;
}

export function EventFormDialog(_props: EventFormDialogProps) {
  return null;
}
