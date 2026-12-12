import { createContext, useContext } from 'react';

export type ToastTone = 'success' | 'error' | 'info';

/** Shows a short message. The same message is never shown twice at once. */
export type ShowToast = (message: string, tone?: ToastTone) => void;

export const ToastContext = createContext<ShowToast | null>(null);

export function useToast(): ShowToast {
  const showToast = useContext(ToastContext);
  if (!showToast) throw new Error('useToast needs a ToastProvider around it');
  return showToast;
}
