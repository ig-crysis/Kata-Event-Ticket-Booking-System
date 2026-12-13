import { Link } from 'react-router';

import { Page } from '../components/layout/Page';
import { buttonStyle } from '../components/ui/Button';
import { TicketCard } from '../components/ui/Card';

export function NotFoundPage() {
  return (
    <Page title="Page not found" data-testid="not-found-page">
      <TicketCard
        className="max-w-2xl"
        stock="bg-stock-other"
        stub={<span className="font-poster text-5xl font-extrabold">404</span>}
      >
        <p className="mb-5 text-lg">
          There is no page at this address. Check it for typing mistakes, or pick an event instead.
        </p>
        <Link to="/" className={buttonStyle('secondary')} data-testid="not-found-home">
          See the events
        </Link>
      </TicketCard>
    </Page>
  );
}
