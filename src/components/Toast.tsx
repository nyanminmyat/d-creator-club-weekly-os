import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  variant: 'success' | 'info' | 'warning';
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const style =
    toast.variant === 'success'
      ? 'border-emerald-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
      : toast.variant === 'warning'
        ? 'border-amber-500/45 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100';

  const icon =
    toast.variant === 'success' ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
    ) : toast.variant === 'warning' ? (
      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
    ) : (
      <Info className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      className={`print-hide fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg ${style}`}
    >
      <div className="mt-0.5">{icon}</div>
      <p className="text-xs leading-relaxed flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
