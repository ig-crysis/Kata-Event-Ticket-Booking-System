import type { ReactNode } from 'react';

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  'data-testid'?: string;
}

export function Modal(_props: ModalProps) {
  return null;
}
