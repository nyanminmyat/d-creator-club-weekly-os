import { useMemo, useState } from 'react';
import { AlertOctagon, Calendar, Link2 } from 'lucide-react';
import type { ContentItem, ContentStatus, TaskItem } from '../types/ops.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface ContentCalendarTabProps {
  content: ContentItem[];
  tasks: TaskItem[];
  highlightedPostId?: string | null;
  onJumpToTask: (taskId: string) => void;
}

const STATUS_OPTIONS: Array<ContentStatus | 'All'> = ['All', 'Posted', 'Ready', 'Editing', 'Blocked'];

export function ContentCalendarTab({
  content,
  tasks,
  highlightedPostId,
  onJumpToTask,
}: ContentCalendarTabProps) {
  const [platformFilter, setPlatformFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'All'>('All');

  const platforms = useMemo(() => {
    const unique = new Set<string>(content.map((c) => c.platform).filter(Boolean));
    return ['All', ...Array.from(unique).sort()];
  }, [content]);

  const taskMap = useMemo(() => {
    const m = new Map<string, TaskItem>();
    for (const t of tasks) m.set(t.id.toUpperCase(), t);
    return m;
  }, [tasks]);

  const filtered = useMemo(() => {
    return content.filter((c) => {
      if (platformFilter !== 'All' && c.platform !== platformFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      return true;
    });
  }, [content, platformFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 p-1">
          {STATUS_OPTIONS.map((status) => {
            const count =
              status === 'All' ? content.length : content.filter((c) => c.status === status).length;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span>{status}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          aria-label="Filter content by platform"
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        >
          {platforms.map((platform) => (
            <option key={platform} value={platform}>
              {platform === 'All' ? 'All Platforms' : platform}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No scheduled content matches these filters.
          </div>
        ) : (
          filtered.map((item) => {
            const linkedTask = item.linkedTaskId
              ? taskMap.get(item.linkedTaskId.toUpperCase())
              : undefined;
            const isHighlighted = highlightedPostId === item.id;
            const isBlocked = item.status === 'Blocked';

            return (
              <article
                key={item.id}
                className={`rounded-lg border p-4 transition-colors ${
                  isBlocked
                    ? 'border-rose-500/40 bg-rose-500/[0.06] dark:bg-rose-500/[0.09]'
                    : isHighlighted
                      ? 'border-emerald-500/50 bg-emerald-500/[0.06]'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-200">
                        {item.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.format}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {item.publishDate}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>

                    <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Owner: <span className="font-medium text-slate-800 dark:text-slate-200">{item.owner}</span> ({item.team})
                    </div>
                  </div>

                  <StatusBadge status={item.status} />
                </div>

                {item.notes && (
                  <p
                    className={`mt-2.5 text-xs leading-relaxed ${
                      isBlocked
                        ? 'text-rose-700 dark:text-rose-300 font-medium'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {item.notes}
                  </p>
                )}

                {item.linkedTaskId && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToTask(item.linkedTaskId!)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium hover:underline cursor-pointer ${
                        isBlocked
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {isBlocked ? (
                        <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        Linked task: {item.linkedTaskId}
                        {linkedTask ? ` (${linkedTask.status} · due ${linkedTask.deadline})` : ''}
                      </span>
                    </button>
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
