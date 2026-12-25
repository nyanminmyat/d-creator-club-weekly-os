import { useMemo, useState } from 'react';
import { ArrowRight, Lock, ShieldCheck, Users } from 'lucide-react';
import { WEEKLY_OPERATING_RHYTHM } from '../data/week1Snapshot.ts';
import type { AccessTier, MemberItem } from '../types/ops.ts';

interface MembersRbacTabProps {
  members: MemberItem[];
}

const RBAC_TIERS: Array<{
  tier: AccessTier;
  rights: string;
  scope: string;
}> = [
  {
    tier: 'Admin/Editor',
    rights: 'Full Edit & Rules Governance',
    scope: 'Sheet owner, RBAC provisioning, AI report generation, and security audit.',
  },
  {
    tier: 'Team Lead/Editor',
    rights: 'Scoped Edit Access',
    scope: 'Update assigned team tasks, content calendar statuses, and weekly reviews.',
  },
  {
    tier: 'Viewer/Form-Only',
    rights: 'Read-Only Sheet + Form Submit',
    scope: 'Cannot modify master rows or formulas; submits updates strictly via 30-sec Google Form.',
  },
];

export function MembersRbacTab({ members }: MembersRbacTabProps) {
  const [tierFilter, setTierFilter] = useState<AccessTier | 'All'>('All');
  const [teamFilter, setTeamFilter] = useState<string>('All');

  const teams = useMemo(() => {
    const s = new Set<string>(members.map((m) => m.team).filter(Boolean));
    return ['All', ...Array.from(s).sort()];
  }, [members]);

  const counts = useMemo(() => {
    return {
      admin: members.filter((m) => m.accessTier === 'Admin/Editor').length,
      lead: members.filter((m) => m.accessTier === 'Team Lead/Editor').length,
      viewer: members.filter((m) => m.accessTier === 'Viewer/Form-Only').length,
    };
  }, [members]);

  const filtered = useMemo(() => {
    return members.filter((m) => {
      if (tierFilter !== 'All' && m.accessTier !== tierFilter) return false;
      if (teamFilter !== 'All' && m.team !== teamFilter) return false;
      return true;
    });
  }, [members, tierFilter, teamFilter]);

  return (
    <div className="space-y-6">
      {/* Weekly Operating Rhythm */}
      <div>
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
          Weekly Operating Rhythm
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {WEEKLY_OPERATING_RHYTHM.map((step, idx) => (
            <div
              key={step.day}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {step.day}
                </span>
                {idx < WEEKLY_OPERATING_RHYTHM.length - 1 && (
                  <ArrowRight className="hidden lg:block h-3 w-3 text-slate-400 shrink-0" aria-hidden="true" />
                )}
              </div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {step.label}
              </div>
              <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {step.detail}
              </p>
              <div className="pt-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {step.owner}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Least-Privilege RBAC Matrix */}
      <div>
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
          Least-Privilege Access Matrix ({members.length} Active)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {RBAC_TIERS.map((entry) => {
            const count =
              entry.tier === 'Admin/Editor'
                ? counts.admin
                : entry.tier === 'Team Lead/Editor'
                  ? counts.lead
                  : counts.viewer;
            const icon =
              entry.tier === 'Admin/Editor' ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              ) : entry.tier === 'Team Lead/Editor' ? (
                <Users className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              );

            return (
              <button
                key={entry.tier}
                type="button"
                onClick={() => setTierFilter(tierFilter === entry.tier ? 'All' : entry.tier)}
                className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  tierFilter === entry.tier
                    ? 'border-emerald-500/50 bg-emerald-500/[0.06]'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                    {icon}
                    <span>{entry.tier}</span>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {count}
                  </span>
                </div>
                <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {entry.rights}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {entry.scope}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Member Directory Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Showing <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-200">{filtered.length}</span> of{' '}
            <span className="font-mono tabular-nums">{members.length}</span> members
            {tierFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setTierFilter('All')}
                className="ml-2 text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Reset tier
              </button>
            )}
          </div>

          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter members by team"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {teams.map((team) => (
              <option key={team} value={team}>
                {team === 'All' ? 'All Squads' : team}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 font-medium text-slate-500 dark:text-slate-400">
                <th className="px-3.5 py-2.5 whitespace-nowrap">ID</th>
                <th className="px-3.5 py-2.5 whitespace-nowrap">Member</th>
                <th className="px-3.5 py-2.5 whitespace-nowrap">Role / Squad</th>
                <th className="px-3.5 py-2.5 whitespace-nowrap">Access Tier</th>
                <th className="px-3.5 py-2.5 whitespace-nowrap text-right">Telegram</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {m.id}
                  </td>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    {m.name}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                    {m.role} · {m.team}
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                    <span
                      className={
                        m.accessTier === 'Admin/Editor'
                          ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                          : m.accessTier === 'Team Lead/Editor'
                            ? 'font-medium text-amber-700 dark:text-amber-300'
                            : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {m.accessTier}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {m.telegram}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
