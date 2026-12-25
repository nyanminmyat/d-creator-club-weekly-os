import { useMemo, useState } from 'react';
import { Download, Link2, Search } from 'lucide-react';
import { buildSafeCsvExport } from '../lib/csvParser.ts';
import type { TaskItem, TaskStatus } from '../types/ops.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface TaskTrackerTabProps {
  tasks: TaskItem[];
  onJumpToPost?: (postId: string) => void;
  initialStatusFilter?: TaskStatus | 'All';
  onExportToast: (message: string) => void;
}

const STATUS_OPTIONS: Array<TaskStatus | 'All'> = ['All', 'Done', 'In Progress', 'Blocked', 'Overdue'];

export function TaskTrackerTab({
  tasks,
  onJumpToPost,
  initialStatusFilter = 'All',
  onExportToast,
}: TaskTrackerTabProps) {
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>(initialStatusFilter);
  const [teamFilter, setTeamFilter] = useState<string>('All');
  const [query, setQuery] = useState<string>('');

  const teams = useMemo(() => {
    const unique = new Set<string>(tasks.map((t) => t.team).filter(Boolean));
    return ['All', ...Array.from(unique).sort()];
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (teamFilter !== 'All' && t.team !== teamFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.owner.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.note.toLowerCase().includes(q)
      );
    });
  }, [tasks, statusFilter, teamFilter, query]);

  const handleSafeExport = () => {
    const csv = buildSafeCsvExport(
      ['Task_ID', 'Category', 'Task_Title', 'Owner', 'Role_Team', 'Deadline', 'Priority', 'Status', 'Notes'],
      filtered.map((t) => [
        t.id,
        t.category,
        t.title,
        t.owner,
        t.roleTeam,
        t.deadline,
        t.priority,
        t.status,
        t.note,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'd-creator-club-tasks-sanitized.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onExportToast(`Exported ${filtered.length} tasks (formula-injection neutralized).`);
  };

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 p-1">
          {STATUS_OPTIONS.map((status) => {
            const count =
              status === 'All' ? tasks.length : tasks.filter((t) => t.status === status).length;
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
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

        <div className="flex items-center gap-2">
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter tasks by team"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {teams.map((team) => (
              <option key={team} value={team}>
                {team === 'All' ? 'All Teams' : team}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSafeExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Safe CSV</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search task ID, deliverable, owner, or blocker note..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="px-3.5 py-2.5 whitespace-nowrap">Task</th>
              <th className="px-3.5 py-2.5">Deliverable &amp; Notes</th>
              <th className="px-3.5 py-2.5 whitespace-nowrap">Owner</th>
              <th className="px-3.5 py-2.5 whitespace-nowrap">Due</th>
              <th className="px-3.5 py-2.5 whitespace-nowrap">Priority</th>
              <th className="px-3.5 py-2.5 whitespace-nowrap text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No tasks match the active filters. Clear search or switch status filter.
                </td>
              </tr>
            ) : (
              filtered.map((task) => {
                const isRisk = task.status === 'Blocked' || task.status === 'Overdue';
                return (
                  <tr
                    key={task.id}
                    className={`transition-colors ${
                      task.status === 'Overdue'
                        ? 'bg-rose-500/[0.06] dark:bg-rose-500/[0.09] hover:bg-rose-500/[0.11]'
                        : task.status === 'Blocked'
                          ? 'bg-amber-500/[0.05] dark:bg-rose-500/[0.06] hover:bg-rose-500/[0.09]'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3.5 py-3 align-top">
                      <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {task.id}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {task.category}
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-top max-w-[340px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                        {task.title}
                      </div>
                      {task.note && (
                        <p
                          className={`mt-1 text-xs leading-relaxed ${
                            isRisk
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {task.note}
                        </p>
                      )}
                      {task.linkedPostId && onJumpToPost && (
                        <button
                          type="button"
                          onClick={() => onJumpToPost(task.linkedPostId!)}
                          className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          <Link2 className="h-3 w-3" aria-hidden="true" />
                          <span>Linked: {task.linkedPostId}</span>
                        </button>
                      )}
                    </td>

                    <td className="px-3.5 py-3 align-top whitespace-nowrap">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {task.owner}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {task.roleTeam}
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-top font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {task.deadline}
                    </td>

                    <td className="px-3.5 py-3 align-top text-xs whitespace-nowrap">
                      <span
                        className={
                          task.priority === 'High'
                            ? 'font-semibold text-rose-600 dark:text-rose-400'
                            : task.priority === 'Medium'
                              ? 'font-medium text-amber-700 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {task.priority}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                      <StatusBadge status={task.status} compact />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
