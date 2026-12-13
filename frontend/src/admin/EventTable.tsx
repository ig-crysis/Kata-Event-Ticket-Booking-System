import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ReactNode } from 'react';

import { categoryNames, type TicketEvent } from '../events/event';
import { formatDateTime, formatPrice } from '../lib/format';

interface EventTableProps {
  events: TicketEvent[];
  isSoonestFirst: boolean;
  onTurnOrder: () => void;
}

const headerStyle = 'px-3 py-2 text-left font-semibold max-lg:hidden';

/**
 * The events for admins: a table on a wide screen, and a card for each event on a smaller one. The roles
 * are written out, because a table that is not laid out as one loses them in some browsers.
 */
export function EventTable({ events, isSoonestFirst, onTurnOrder }: EventTableProps) {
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
          <EventRow key={event.id} event={event} />
        ))}
      </tbody>
    </table>
  );
}

function EventRow({ event }: { event: TicketEvent }) {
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
        <strong data-testid="admin-cell-name">{event.name}</strong>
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
    </tr>
  );
}

/** On a card every value has its label in front, because the header of the table is hidden there. */
function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <td
      role="cell"
      className="wrap-anywhere max-lg:grid max-lg:grid-cols-[5.5rem_minmax(0,1fr)] lg:px-3 lg:py-3"
    >
      <span aria-hidden="true" className="text-ink-soft lg:hidden">
        {label}
      </span>
      {children}
    </td>
  );
}
