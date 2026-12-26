import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Eye, ShieldAlert } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const normalized = status.trim().toLowerCase();

  if (
    normalized === 'done' ||
    normalized === 'posted' ||
    normalized === 'ready' ||
    normalized.includes('on track') ||
    normalized.includes('green')
  ) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  // Check red / action needed before amber so legacy "Amber / Red - Action Needed" stays red
  if (normalized === 'overdue' || normalized.includes('action needed') || normalized.includes('red')) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/15 font-semibold text-rose-700 dark:text-rose-200 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (normalized === 'blocked') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-rose-500/35 bg-rose-500/10 font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (normalized.includes('needs review') || normalized === 'amber - watch') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (normalized === 'in progress' || normalized === 'editing' || normalized === 'draft') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (normalized.includes('untrusted') || normalized.includes('flagged')) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {status}
    </span>
  );
}
