import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { KpiSummary } from '../types/ops.ts';

interface KpiPulseRowProps {
  kpis: KpiSummary;
  onJumpToRisk: () => void;
  onJumpToSecurity: () => void;
}

export function KpiPulseRow({ kpis, onJumpToRisk, onJumpToSecurity }: KpiPulseRowProps) {
  const riskTotal = kpis.blockedCount + kpis.overdueCount;
  const contentShipped = kpis.contentPostedCount + kpis.contentReadyCount;

  const pulseStyles =
    kpis.healthPulse.level === 'green'
      ? {
          card: 'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10',
          text: 'text-emerald-700 dark:text-emerald-300',
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />,
        }
      : kpis.healthPulse.level === 'amber'
        ? {
            card: 'border-amber-500/35 bg-amber-500/5 dark:bg-amber-500/10',
            text: 'text-amber-700 dark:text-amber-300',
            icon: <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />,
          }
        : {
            card: 'border-rose-500/40 bg-rose-500/5 dark:bg-rose-500/10',
            text: 'text-rose-700 dark:text-rose-300',
            icon: <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />,
          };

  return (
    <section aria-label="Weekly KPI Pulse" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {/* 1. Completion Rate */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between gap-2">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Completion Rate
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white">
            {kpis.completionRate.toFixed(1)}%
          </span>
          <span className="font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400">
            {kpis.doneCount}/{kpis.totalTasks} Done
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, kpis.completionRate))}%` }}
          />
        </div>
      </div>

      {/* 2. Blocked & Overdue */}
      <button
        type="button"
        onClick={onJumpToRisk}
        className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between gap-2 hover:border-rose-400/60 dark:hover:border-rose-500/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Blocked &amp; Overdue
          </span>
          {riskTotal > 0 && (
            <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              Review
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span
            className={`font-mono text-2xl font-semibold tabular-nums tracking-tight ${
              riskTotal > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {riskTotal}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {kpis.blockedCount} Blocked · {kpis.overdueCount} Overdue
          </span>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {kpis.inProgressCount} In Progress on active sprint
        </div>
      </button>

      {/* 3. Content Ready / Posted */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between gap-2">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Content Ready / Posted
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white">
            {contentShipped}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
              {' '}
              of {kpis.contentTotal}
            </span>
          </span>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {kpis.contentPostedCount} Posted · {kpis.contentReadyCount} Ready ·{' '}
          <span className={kpis.contentBlockedCount > 0 ? 'text-rose-600 dark:text-rose-400 font-medium' : ''}>
            {kpis.contentBlockedCount} Blocked
          </span>
        </div>
      </div>

      {/* 4. Active Members */}
      <button
        type="button"
        onClick={onJumpToSecurity}
        className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col justify-between gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Members
          </span>
          {kpis.flaggedUpdatesCount > 0 && (
            <span className="font-mono text-[11px] font-medium text-amber-600 dark:text-amber-400">
              {kpis.flaggedUpdatesCount} Flagged
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-white">
            {kpis.activeMembers}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">RBAC Active</span>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {kpis.formOnlyCount} Form-Only · {kpis.editorsCount} Editors
        </div>
      </button>

      {/* 5. Club Health Pulse */}
      <div className={`rounded-xl border p-4 flex flex-col justify-between gap-2 ${pulseStyles.card}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Club Health Pulse
          </span>
          {pulseStyles.icon}
        </div>
        <div className={`font-display text-sm sm:text-base font-bold leading-snug ${pulseStyles.text}`}>
          {kpis.healthPulse.label}
        </div>
        <div className="text-[11px] leading-snug text-slate-600 dark:text-slate-300/90">
          {kpis.healthPulse.summary}
        </div>
      </div>
    </section>
  );
}
