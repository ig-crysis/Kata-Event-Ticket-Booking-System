import { Page } from '../components/layout/Page';
import { EmptyState } from '../components/ui/EmptyState';

export function LoginPage() {
  return (
    <Page title="Log in" data-testid="login-page">
      <EmptyState title="Not open yet">This page is still being built.</EmptyState>
    </Page>
  );
}
