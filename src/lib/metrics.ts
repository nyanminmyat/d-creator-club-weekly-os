import type {
  ContentItem,
  HealthPulse,
  KpiSummary,
  MemberItem,
  TaskItem,
  WeeklyUpdateItem,
} from '../types/ops.ts';
import { scanForPromptInjection } from './security.ts';

export function computeHealthPulse(blockedCount: number, overdueCount: number): HealthPulse {
  const riskTotal = blockedCount + overdueCount;
  if (riskTotal === 0) {
    return {
      level: 'green',
      label: 'Green - On Track',
      shortLabel: 'Green',
      summary: 'No blocked or overdue items across the active sprint.',
    };
  }
  if (riskTotal === 1) {
    return {
      level: 'amber',
      label: 'Amber - Watch',
      shortLabel: 'Amber',
      summary: '1 blocked or overdue item requires owner follow-up this week.',
    };
  }
  return {
    level: 'red',
    label: 'Amber / Red - Action Needed',
    shortLabel: 'Amber / Red',
    summary: `${riskTotal} critical items (${blockedCount} Blocked, ${overdueCount} Overdue) require Ko Nay or lead intervention.`,
  };
}

export function computeKpis(
  tasks: TaskItem[],
  content: ContentItem[],
  members: MemberItem[],
  updates: WeeklyUpdateItem[],
): KpiSummary {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeContent = Array.isArray(content) ? content : [];
  const safeMembers = Array.isArray(members) ? members : [];
  const safeUpdates = Array.isArray(updates) ? updates : [];

  const totalTasks = safeTasks.length;
  const doneCount = safeTasks.filter((t) => t?.status === 'Done').length;
  const inProgressCount = safeTasks.filter((t) => t?.status === 'In Progress').length;
  const blockedCount = safeTasks.filter((t) => t?.status === 'Blocked').length;
  const overdueCount = safeTasks.filter((t) => t?.status === 'Overdue').length;
  const completionRate = totalTasks > 0 ? Number(((doneCount / totalTasks) * 100).toFixed(1)) : 0;

  const contentTotal = safeContent.length;
  const contentPostedCount = safeContent.filter((c) => c?.status === 'Posted').length;
  const contentReadyCount = safeContent.filter((c) => c?.status === 'Ready').length;
  const contentEditingCount = safeContent.filter((c) => c?.status === 'Editing').length;
  const contentBlockedCount = safeContent.filter((c) => c?.status === 'Blocked').length;

  const activeList = safeMembers.filter((m) => m?.active);
  const activeMembers = activeList.length;
  const adminCount = activeList.filter((m) => m?.accessTier === 'Admin/Editor').length;
  const teamLeadCount = activeList.filter((m) => m?.accessTier === 'Team Lead/Editor').length;
  const editorsCount = adminCount + teamLeadCount;
  const formOnlyCount = activeList.filter((m) => m?.accessTier === 'Viewer/Form-Only').length;

  const flaggedUpdatesCount = safeUpdates.filter(
    (u) => scanForPromptInjection(String(u?.rawNote ?? u?.sanitizedNote ?? '')).flagged,
  ).length;

  return {
    totalTasks,
    doneCount,
    inProgressCount,
    blockedCount,
    overdueCount,
    completionRate,
    contentTotal,
    contentPostedCount,
    contentReadyCount,
    contentEditingCount,
    contentBlockedCount,
    activeMembers,
    editorsCount,
    adminCount,
    teamLeadCount,
    formOnlyCount,
    flaggedUpdatesCount,
    healthPulse: computeHealthPulse(blockedCount, overdueCount),
  };
}
