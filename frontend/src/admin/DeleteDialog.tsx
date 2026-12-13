import type { TicketEvent } from '../events/event';

interface DeleteDialogProps {
  event: TicketEvent;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteDialog(_props: DeleteDialogProps) {
  return null;
}
