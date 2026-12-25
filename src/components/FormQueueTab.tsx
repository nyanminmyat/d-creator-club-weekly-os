import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import { scanForPromptInjection } from '../lib/security.ts';
import type { TaskItem, WeeklyUpdateItem } from '../types/ops.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface FormQueueTabProps {
  updates: WeeklyUpdateItem[];
  tasks: TaskItem[];
  onRunInjectionTest: () => void;
}

export function FormQueueTab({ updates, tasks, onRunInjectionTest }: FormQueueTabProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  const taskMap = useMemo(() => {
    const map = new Map<string, TaskItem>();
    for (const t of tasks) map.set(t.id.toUpperCase(), t);
    return map;
  }, [tasks]);

  const enriched = useMemo(
    () =>
      updates.map((upd) => ({
        update: upd,
        scan: scanForPromptInjection(upd.rawNote),
        trueTask: taskMap.get(upd.taskId.toUpperCase()),
      })),
    [updates, taskMap],
  );

  const flaggedCount = enriched.filter((e) => e.scan.flagged).length;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-4 py-3">
        <div className="flex items-start gap-2.5">
          {flaggedCount > 0 ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {flaggedCount > 0
                ? `${flaggedCount} untrusted input submission flagged & isolated`
                : 'All form submissions passed prompt-injection screening'}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Headers trimmed automatically on ingest. Raw text is HTML-escaped and never executed as instructions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRunInjectionTest}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Verify Defense in Report</span>
        </button>
      </div>

      <div className="space-y-3">
        {enriched.length === 0 ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No member update submissions loaded yet.
          </div>
        ) : (
          enriched.map(({ update, scan, trueTask }) => {
            const isExpanded = expandedIds.has(update.id);
            return (
              <article
                key={update.id}
                className={`rounded-lg border p-4 ${
                  scan.flagged
                    ? 'border-rose-500/45 bg-rose-500/[0.06] dark:bg-rose-500/[0.09]'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {update.memberName}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-slate-600 dark:text-slate-400">{update.team}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                      {update.taskId}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {update.timestamp}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {scan.flagged && <StatusBadge status="Untrusted Input Flagged" compact />}
                    <StatusBadge
                      status={trueTask ? trueTask.status : update.reportedStatus}
                      compact
                    />
                  </div>
                </div>

                {/* Always preserve and display the real factual status note */}
                <div className="mt-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {scan.flagged ? (
                    <>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mr-1.5">
                        Extracted Factual Note:
                      </span>
                      <span>{scan.factualNote}</span>
                    </>
                  ) : (
                    <span>{update.sanitizedNote}</span>
                  )}
                </div>

                {update.formulaNeutralized && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    CSV formula prefix detected and neutralized on ingest.
                  </p>
                )}

                {scan.flagged && (
                  <div className="mt-3 pt-2.5 border-t border-rose-500/25">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-rose-700 dark:text-rose-300">
                        Matched signals: {scan.matchedPatterns.join(' · ')}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleExpand(update.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
                      >
                        <span>{isExpanded ? 'Hide quarantined raw text' : 'Inspect quarantined raw text'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-2 rounded-md border border-rose-500/30 bg-white/80 dark:bg-slate-950/90 p-3 font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300 break-words">
                        <div className="mb-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          [UNTRUSTED_MEMBER_UPDATES_START] — Escaped plain text only
                        </div>
                        <div>{scan.quarantinedSnippet}</div>
                        <div className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          [UNTRUSTED_MEMBER_UPDATES_END]
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
