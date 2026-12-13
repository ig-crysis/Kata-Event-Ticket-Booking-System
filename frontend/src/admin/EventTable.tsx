import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '../components/ui/Button';
import { categoryNames, type TicketEvent } from '../events/event';
import { formatDateTime, formatPrice } from '../lib/format';

interface RowActions {
  onEdit: (event: TicketEvent) => void;
  onAddSeats: (event: TicketEvent) => void;
  onDelete: (event: TicketEvent) => void;
}

interface EventTableProps extends RowActions {
  events: TicketEvent[];
  isSoonestFirst: boolean;
  onTurnOrder: () => void;
}

const headerStyle = 'px-3 py-2 text-left font-semibold max-lg:hidden';

/**
 * The events for admins: a table on a wide screen, and a card for each event on a smaller one. The roles
 * are written out, because a table that is not laid out as one loses them in some browsers.
 */
export function EventTable({ events, isSoonestFirst, onTurnOrder, ...actions }: EventTableProps) {
  const Arrow = isSoonestFirst ? ArrowUp : ArrowDown;

  return (
    <table
      role="table"
      className="w-full max-lg:block lg:rounded-sheet lg:bg-sheet"
      data-testid="admin-table"
    >
      <thead role="rowgroup" className="max-lg:block">
        <tr role="row" className="border-line max-lg:block lg:border-b-2">
          <th role="columnheader" className={headerStyle}>
            Code
          </th>
          <th role="columnheader" className={headerStyle}>
            Name
          </th>
          <th role="columnheader" className={headerStyle}>
            Category
          </th>
          <th
            role="columnheader"
            aria-sort={isSoonestFirst ? 'ascending' : 'descending'}
            className="text-left max-lg:block"
          >
            <button
              type="button"
              className="flex min-h-11 items-center gap-1 px-3 font-semibold hover:underline"
              data-testid="admin-sort-date"
              onClick={onTurnOrder}
            >
              Date
              <Arrow aria-hidden="true" className="size-4" />
            </button>
          </th>
          <th role="columnheader" className={headerStyle}>
            Price
          </th>
          <th role="columnheader" className={headerStyle}>
            Seats
          </th>
          <th role="columnheader" className={headerStyle}>
            Actions
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-lg:grid max-lg:gap-4">
        {events.map((event) => (
          <EventRow key={event.id} event={event} {...actions} />
        ))}
      </tbody>
    </table>
  );
}

interface EventRowProps extends RowActions {
  event: TicketEvent;
}

function EventRow({ event, onEdit, onAddSeats, onDelete }: EventRowProps) {
  const buttonStyle = 'px-2! lg:min-h-9';

  return (
    <tr
      role="row"
      className="border-line max-lg:grid max-lg:gap-2 max-lg:rounded-sheet max-lg:bg-sheet max-lg:p-5 lg:border-b lg:last:border-b-0"
      data-testid={`admin-row-${event.code}`}
    >
      <Cell label="Code">
        <span data-testid="admin-cell-code">{event.code}</span>
      </Cell>
      <Cell label="Name">
        <div className="wrap-anywhere">
          <strong data-testid="admin-cell-name">{event.name}</strong>
          <p className="text-sm text-ink-soft" data-testid="admin-cell-venue">
            {event.venue}
          </p>
        </div>
      </Cell>
      <Cell label="Category">
        <span data-testid="admin-cell-category">{categoryNames[event.category]}</span>
      </Cell>
      <Cell label="Date">
        <time dateTime={event.startsAt} data-testid="admin-cell-date">
          {formatDateTime(event.startsAt)}
        </time>
      </Cell>
      <Cell label="Price">
        <span data-testid="admin-cell-price">{formatPrice(event.price)}</span>
      </Cell>
      <Cell label="Seats">
        <span data-testid="admin-cell-seats">{event.seatsAvailable}</span>
      </Cell>
      <td role="cell" className="lg:px-3 lg:py-3">
        <div className="-mx-2 flex flex-wrap gap-x-1 lg:flex-nowrap">
          <Button
            variant="quiet"
            className={buttonStyle}
            aria-label={`Edit ${event.name}`}
            data-testid="admin-edit"
            onClick={() => onEdit(event)}
          >
            Edit
          </Button>
          <Button
            variant="quiet"
            className={`${buttonStyle} whitespace-nowrap`}
            aria-label={`Add seats to ${event.name}`}
            data-testid="admin-add-seats"
            onClick={() => onAddSeats(event)}
          >
            Add seats
          </Button>
          <Button
            variant="quiet"
            className={`${buttonStyle} text-serial!`}
            aria-label={`Delete ${event.name}`}
            data-testid="admin-delete"
            onClick={() => onDelete(event)}
          >
            Delete
          </Button>
        </div>
      </td>
    </tr>
  );
}

/** On a card every value has its label in front, because the header of the table is hidden there. */
function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <td
      role="cell"
      className="max-lg:grid max-lg:grid-cols-[5.5rem_minmax(0,1fr)] max-lg:wrap-anywhere lg:px-3 lg:py-3"
    >
      <span aria-hidden="true" className="text-ink-soft lg:hidden">
        {label}
      </span>
      {children}
    </td>
  );
}
