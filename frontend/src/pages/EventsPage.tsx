import { Page } from '../components/layout/Page';
import { EmptyState } from '../components/ui/EmptyState';

export function EventsPage() {
  return (
    <Page title="Upcoming events" data-testid="events-page">
      <EmptyState title="Not open yet">This page is still being built.</EmptyState>
    </Page>
  );
}
