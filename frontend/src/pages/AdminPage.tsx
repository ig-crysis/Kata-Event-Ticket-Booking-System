import { useState } from 'react';

import { EventTable } from '../admin/EventTable';
import { Page } from '../components/layout/Page';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Field';
import { Skeleton } from '../components/ui/Skeleton';
import { NO_FILTERS } from '../events/filters';
import { sortEvents } from '../events/sorting';
import { useEvents } from '../events/useEvents';
import { eventCount } from '../lib/format';

export function AdminPage() {
  const { events, error, retry } = useEvents(NO_FILTERS);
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
      </div>
      {content()}
    </Page>
  );
}
