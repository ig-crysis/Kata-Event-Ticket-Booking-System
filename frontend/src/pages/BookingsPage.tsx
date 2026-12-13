import { Page } from '../components/layout/Page';
import { EmptyState } from '../components/ui/EmptyState';

export function BookingsPage() {
  return (
    <Page title="My bookings" data-testid="bookings-page">
      <EmptyState title="Not open yet">This page is still being built.</EmptyState>
    </Page>
  );
}
