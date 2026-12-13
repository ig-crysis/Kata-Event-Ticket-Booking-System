import { useState } from 'react';

import { AddSeatsDialog } from '../admin/AddSeatsDialog';
import { DeleteDialog } from '../admin/DeleteDialog';
import { EventFormDialog } from '../admin/EventFormDialog';
import { EventTable } from '../admin/EventTable';
import { Page } from '../components/layout/Page';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Field';
import { Skeleton } from '../components/ui/Skeleton';
import type { TicketEvent } from '../events/event';
import { NO_FILTERS } from '../events/filters';
import { sortEvents } from '../events/sorting';
import { useEvents } from '../events/useEvents';
import { eventCount, seatCount } from '../lib/format';
import { useToast } from '../toast/toastContext';

type OpenDialog = { kind: 'create' } | { kind: 'edit' | 'addSeats' | 'delete'; event: TicketEvent };

export function AdminPage() {
  const { events, error, retry, reloadEvent, putEvent, removeEvent } = useEvents(NO_FILTERS);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const showToast = useToast();
  const [search, setSearch] = useState('');
  const [isSoonestFirst, setIsSoonestFirst] = useState(true);

  const text = search.trim().toLowerCase();
  const found = sortEvents(events ?? [], 'date').filter(({ name, code }) =>
    [name, code].some((value) => value.toLowerCase().includes(text)),
  );
  if (!isSoonestFirst) found.reverse();

  const content = () => {
    if (error) {
      return (
        <EmptyState
          title="The events could not be loaded"
          data-testid="admin-error"
          action={
            <Button data-testid="admin-retry" onClick={retry}>
              Try again
            </Button>
          }
        >
          {error}
        </EmptyState>
      );
    }
    if (!events) {
      return (
        <div role="status" className="grid gap-3" data-testid="admin-loading">
          <span className="sr-only">Loading the events</span>
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      );
    }
    if (found.length === 0) {
      return (
        <EmptyState
          title={events.length === 0 ? 'No upcoming events' : 'No events match your search'}
          data-testid="admin-empty"
        >
          {events.length === 0 ? 'New events appear here.' : 'Try another name or code.'}
        </EmptyState>
      );
    }
    return (
      <EventTable
        events={found}
        isSoonestFirst={isSoonestFirst}
        onTurnOrder={() => setIsSoonestFirst(!isSoonestFirst)}
        onEdit={(event) => setDialog({ kind: 'edit', event })}
        onAddSeats={(event) => setDialog({ kind: 'addSeats', event })}
        onDelete={(event) => setDialog({ kind: 'delete', event })}
      />
    );
  };

  const close = () => setDialog(null);
  const finish = (message: string) => {
    close();
    showToast(message, 'success');
  };

  const openDialog = () => {
    if (!dialog) return null;
    if (dialog.kind === 'create') {
      return (
        <EventFormDialog
          onClose={close}
          onSaved={(event) => {
            putEvent(event);
            finish(`${event.name} was created`);
          }}
          onReloaded={putEvent}
          onUncertain={retry}
        />
      );
    }

    const { kind, event } = dialog;
    if (kind === 'edit') {
      return (
        <EventFormDialog
          event={event}
          onClose={() => {
            close();
            reloadEvent(event.id); // An edit without an answer may have worked.
          }}
          onSaved={(saved) => {
            putEvent(saved);
            finish(`${saved.name} was saved`);
          }}
          onReloaded={putEvent}
          onUncertain={retry}
        />
      );
    }
    if (kind === 'addSeats') {
      return (
        <AddSeatsDialog
          event={event}
          onClose={close}
          onSaved={(saved) => {
            putEvent(saved);
            finish(`${saved.name} now has ${seatCount(saved.seatsAvailable)}`);
          }}
          onReloaded={putEvent}
        />
      );
    }
    return (
      <DeleteDialog
        event={event}
        onClose={close}
        onDeleted={() => {
          removeEvent(event.id);
          finish(`${event.name} was deleted`);
        }}
      />
    );
  };

  return (
    <Page title="Manage events" data-testid="admin-page">
      <p className="mb-6 max-w-prose" data-testid="admin-upcoming-note">
        This list shows upcoming events only. Events that have started are not listed.
      </p>
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="grow sm:max-w-sm">
          <Input
            label="Search by name or code"
            type="search"
            value={search}
            data-testid="admin-search"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <p role="status" className="py-2 font-semibold" data-testid="admin-count">
          {events && eventCount(found.length)}
        </p>
        <Button
          className="ml-auto"
          data-testid="admin-create"
          onClick={() => setDialog({ kind: 'create' })}
        >
          Create event
        </Button>
      </div>
      {content()}
      {openDialog()}
    </Page>
  );
}
