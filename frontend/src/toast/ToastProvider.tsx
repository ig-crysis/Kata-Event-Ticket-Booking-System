import type { ReactNode } from 'react';

import { ToastContext } from './toastContext';

export function ToastProvider({ children }: { children: ReactNode }) {
  return <ToastContext value={() => undefined}>{children}</ToastContext>;
}
