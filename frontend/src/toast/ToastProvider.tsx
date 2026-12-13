import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { type ShowToast, ToastContext, type ToastTone } from './toastContext';

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

const looks = {
  success: { icon: CircleCheck, stripe: 'bg-stock-sports' },
  error: { icon: CircleAlert, stripe: 'bg-stock-concert' },
  info: { icon: Info, stripe: 'bg-stock-conference' },
};

/** Errors stay longer, because they usually need a next step. */
const DURATION_MS = { success: 5000, info: 5000, error: 10_000 };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const showToast: ShowToast = useCallback((message, tone = 'info') => {
    const toast = { id: nextId.current++, message, tone };
    setToasts((current) => [...current.filter((other) => other.message !== message), toast]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const messages = (shown: Toast[]) =>
    shown.map((toast) => <ToastMessage key={toast.id} toast={toast} onDismiss={dismiss} />);

  return (
    <ToastContext value={showToast}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 grid gap-3 sm:left-auto sm:w-96">
        {/* Always there, because screen readers only announce changes inside an existing region. */}
        <div role="status" aria-atomic="false" className="contents">
          {messages(toasts.filter(({ tone }) => tone !== 'error'))}
        </div>
        {messages(toasts.filter(({ tone }) => tone === 'error'))}
      </div>
    </ToastContext>
  );
}

function ToastMessage({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const { id, message, tone } = toast;
  const { icon: Icon, stripe } = looks[tone];

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), DURATION_MS[tone]);
    return () => clearTimeout(timer);
  }, [id, tone, onDismiss]);

  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      data-testid={`toast-${tone}`}
      className="pointer-events-auto flex items-stretch overflow-hidden rounded-sheet bg-sheet shadow-float"
    >
      <span className={`grid w-12 shrink-0 place-items-center ${stripe}`}>
        <Icon aria-hidden="true" />
      </span>
      <p className="grow self-center px-4 py-3 font-semibold">{message}</p>
      <button
        type="button"
        aria-label="Dismiss"
        data-testid="toast-dismiss"
        className="grid w-11 shrink-0 place-items-center -outline-offset-4 hover:bg-paper"
        onClick={() => onDismiss(id)}
      >
        <X aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
