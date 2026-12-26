import type {
  ContentItem,
  HealthPulse,
  KpiSummary,
  MemberItem,
  TaskItem,
  WeeklyUpdateItem,
} from '../types/ops.ts';
import { scanForPromptInjection } from './security.ts';

export function computeHealthPulse(
  blockedCount: number,
  overdueCount: number,
  flaggedCount = 0,
): HealthPulse {
  const riskTotal = blockedCount + overdueCount;

  if (riskTotal === 0 && flaggedCount === 0) {
    return {
      level: 'green',
      label: 'On Track',
      shortLabel: 'On Track',
      summary: 'No blocked, overdue, or flagged items across the active sprint.',
    };
  }

  if (riskTotal >= 2) {
    const flaggedNote = flaggedCount > 0 ? `; ${flaggedCount} flagged` : '';
    return {
      level: 'red',
      label: 'Action Needed',
      shortLabel: 'Action Needed',
      summary: `${riskTotal} critical items (${blockedCount} Blocked, ${overdueCount} Overdue) require Ko Nay or lead intervention${flaggedNote}.`,
    };
  }

  const flaggedLabel = `${flaggedCount} flagged update${flaggedCount === 1 ? '' : 's'}`;
  let summary: string;
  if (riskTotal === 1 && flaggedCount > 0) {
    const riskType = blockedCount === 1 ? 'Blocked' : 'Overdue';
    summary = `1 critical item (${riskType}) and ${flaggedLabel} require review.`;
  } else if (riskTotal === 1) {
    const riskType = blockedCount === 1 ? 'Blocked' : 'Overdue';
    summary = `1 critical item (${riskType}) requires owner follow-up this week.`;
  } else {
    summary = `${flaggedLabel} pending security review before reporting.`;
  }

  return {
    level: 'amber',
    label: 'Needs Review',
    shortLabel: 'Needs Review',
    summary,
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
    healthPulse: computeHealthPulse(blockedCount, overdueCount, flaggedUpdatesCount),
  };
}
