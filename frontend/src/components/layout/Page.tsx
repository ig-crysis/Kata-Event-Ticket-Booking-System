import type { ReactNode } from 'react';

interface PageProps {
  title: string;
  children: ReactNode;
  'data-testid': string;
}

export function Page({ children }: PageProps) {
  return <>{children}</>;
}
