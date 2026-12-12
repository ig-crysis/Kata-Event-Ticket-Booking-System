import { Page } from '../components/layout/Page';
import { EmptyState } from '../components/ui/EmptyState';

export function RegisterPage() {
  return (
    <Page title="Create an account" data-testid="register-page">
      <EmptyState title="Not open yet">This page is still being built.</EmptyState>
    </Page>
  );
}
