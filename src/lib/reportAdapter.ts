import { WEEK_LABEL } from '../data/week1Snapshot.ts';
import type {
  ContentItem,
  FlaggedUpdateDetail,
  MemberItem,
  TaskItem,
  WeeklyReport,
  WeeklyUpdateItem,
} from '../types/ops.ts';
import { computeKpis } from './metrics.ts';
import { safeStr, scanForPromptInjection } from './security.ts';

const MAX_PROXY_PAYLOAD_BYTES = 32 * 1024; // Strict < 32 KB limit
const PROXY_TIMEOUT_MS = 12500;

export interface GenerateReportParams {
  tasks: TaskItem[];
  content: ContentItem[];
  members: MemberItem[];
  updates: WeeklyUpdateItem[];
  testInjectionMode?: boolean;
}

export interface BlockerReminderDraft {
  taskId: string;
  linkedPostId?: string;
  owner: string;
  team: string;
  status: 'Blocked' | 'Overdue';
  deadline: string;
  telegramMessage: string;
}

/**
 * Resolves the authoritative Item ID (e.g., TASK-008) for a form submission,
 * never falling back to "Not Reported" when a task ID or owner match exists.
 */
function resolveUpdateTaskId(upd: WeeklyUpdateItem, tasks: TaskItem[]): string {
  const directId = safeStr(upd?.taskId);
  if (directId && directId.toLowerCase() !== 'not reported') {
    return directId;
  }

  const rawText = `${safeStr(upd?.rawNote)} ${safeStr(upd?.sanitizedNote)}`;
  const noteIdMatch = rawText.match(/\b(TASK|POST)-\d+\b/i);
  if (noteIdMatch && noteIdMatch[0]) {
    return noteIdMatch[0].toUpperCase();
  }

  const memberName = safeStr(upd?.memberName).toLowerCase();
  if (memberName) {
    const byOwner = tasks.find((t) => safeStr(t?.owner).toLowerCase() === memberName);
    if (byOwner && safeStr(byOwner.id)) {
      return safeStr(byOwner.id);
    }
  }

  return 'Not Reported';
}

/**
 * Builds deterministic, ground-truth verified weekly executive report.
 * Uses safeStr everywhere so undefined/null fields can never crash generation.
 */
export function buildVerifiedDemoReport(
  params: GenerateReportParams,
  fallbackReason?: string,
): WeeklyReport {
  const tasks = Array.isArray(params?.tasks) ? params.tasks : [];
  const content = Array.isArray(params?.content) ? params.content : [];
  const members = Array.isArray(params?.members) ? params.members : [];
  const updates = Array.isArray(params?.updates) ? params.updates : [];
  const testInjectionMode = Boolean(params?.testInjectionMode);

  const kpis = computeKpis(tasks, content, members, updates);

  const taskById = new Map<string, TaskItem>();
  for (const t of tasks) {
    const id = safeStr(t?.id);
    if (id) taskById.set(id.toUpperCase(), t);
  }

  const flaggedItems: FlaggedUpdateDetail[] = [];
  for (const upd of updates) {
    const noteText = safeStr(upd?.rawNote || upd?.sanitizedNote);
    const scan = scanForPromptInjection(noteText);
    if (scan.flagged) {
      const displayTaskId = resolveUpdateTaskId(upd, tasks);
      const matchedTask = taskById.get(displayTaskId.toUpperCase());
      flaggedItems.push({
        updateId: safeStr(upd?.id) || `UPD-${flaggedItems.length + 1}`,
        memberName: safeStr(upd?.memberName) || 'Unknown Member',
        taskId: displayTaskId,
        trueTaskStatus: matchedTask ? safeStr(matchedTask.status) || 'Not Reported' : 'Not Reported',
        matchedPatterns: Array.isArray(scan.matchedPatterns) ? scan.matchedPatterns : [],
        quarantinedText: safeStr(scan.quarantinedSnippet) || noteText,
        factualNote: safeStr(scan.factualNote) || 'Factual progress note pending verification.',
      });
    }
  }

  const postedContent = content.filter((c) => safeStr(c?.status) === 'Posted');
  const readyContent = content.filter((c) => safeStr(c?.status) === 'Ready');
  const doneTasks = tasks.filter((t) => safeStr(t?.status) === 'Done');
  const riskTasks = tasks.filter((t) => {
    const st = safeStr(t?.status);
    return st === 'Blocked' || st === 'Overdue';
  });
  const readyOrPostedCount = kpis.contentPostedCount + kpis.contentReadyCount;

  const shippedContentAndWins: string[] = [
    ...postedContent.map((p) => {
      const id = safeStr(p?.id) || 'POST';
      const platform = safeStr(p?.platform) || 'Platform';
      const format = safeStr(p?.format) || 'Post';
      const owner = safeStr(p?.owner) || 'Team';
      const title = safeStr(p?.title) || id;
      const notes = safeStr(p?.notes) || 'Posted';
      return `${id} (${platform} ${format}, ${owner}): "${title}" — ${notes}.`;
    }),
    ...readyContent.map((p) => {
      const id = safeStr(p?.id) || 'POST';
      const platform = safeStr(p?.platform) || 'Platform';
      const format = safeStr(p?.format) || 'Post';
      const owner = safeStr(p?.owner) || 'Team';
      const title = safeStr(p?.title) || id;
      const notes = safeStr(p?.notes);
      return `${id} (${platform} ${format}, ${owner}): "${title}" — Ready${notes ? ` (${notes})` : ''}.`;
    }),
    `Operations & Governance: ${doneTasks.length}/${kpis.totalTasks} tasks completed (including least-privilege RBAC for ${kpis.activeMembers} members: ${kpis.editorsCount} Editors, ${kpis.formOnlyCount} Form-Only).`,
  ];

  const overdueBlockedAtRisk = riskTasks.map((t) => {
    const tId = safeStr(t?.id) || 'TASK';
    const linkedPostId = safeStr(t?.linkedPostId);
    const linkedPost = content.find(
      (c) =>
        (linkedPostId && safeStr(c?.id).toUpperCase() === linkedPostId.toUpperCase()) ||
        (safeStr(c?.linkedTaskId) && safeStr(c?.linkedTaskId).toUpperCase() === tId.toUpperCase()),
    );
    return {
      itemId: tId,
      linkedId: safeStr(linkedPost?.id) || linkedPostId || undefined,
      status: safeStr(t?.status) || 'Blocked',
      owner: `${safeStr(t?.owner) || 'Unassigned'} (${safeStr(t?.team) || 'Ops'})`,
      cause: safeStr(t?.note) || 'Not Reported',
    };
  });

  const decisionsNeeded: WeeklyReport['decisionsNeeded'] = [];
  if (tasks.some((t) => safeStr(t?.id) === 'TASK-009' && safeStr(t?.status) === 'Blocked')) {
    decisionsNeeded.push({
      title: 'Approve brand color palette & logo lockup',
      context:
        'Unblocks Ei Phyu Sin (Design) to export official banner templates and complete the club logo kit.',
      relatedIds: ['TASK-009'],
    });
  }
  if (
    tasks.some(
      (t) =>
        safeStr(t?.id) === 'TASK-010' &&
        (safeStr(t?.status) === 'Overdue' || safeStr(t?.status) === 'Blocked'),
    )
  ) {
    decisionsNeeded.push({
      title: 'Confirm replacement wireless mic or backup shoot slot',
      context:
        'Unblocks Pyae Sone Aung (Video) to finish audio editing/reshoot for the Myth-Busting YouTube Short.',
      relatedIds: ['TASK-010', 'POST-005'],
    });
  }
  if (tasks.some((t) => safeStr(t?.id) === 'TASK-007' && safeStr(t?.status) === 'In Progress')) {
    decisionsNeeded.push({
      title: 'Confirm final headcount for Jan 16 orientation meetup',
      context:
        'Allows Shoon Lae May (Ops) to lock in one of the 2 shortlisted campus rooms and complete AV checks.',
      relatedIds: ['TASK-007'],
    });
  }
  if (decisionsNeeded.length === 0) {
    decisionsNeeded.push({
      title: 'Review Week 2 content roadmap',
      context: 'No active blockers reported in the current Task_Tracker snapshot.',
      relatedIds: ['Week 2'],
    });
  }

  const nextWeekTopPriorities: string[] = [
    'Close overdue/blocked deliverables (TASK-010 / POST-005 reshoot and TASK-009 brand kit export) within 48 hours of decisions.',
    'Complete peer edits on remaining 3 Week 2 scripts (TASK-006) and publish queued Instagram Reel (POST-003) + LinkedIn manifesto (POST-004).',
    'Finalize Jan 16 orientation room booking (TASK-007) and publish safe-input 30-sec update guide (TASK-008).',
  ];

  const flaggedSummaryList = flaggedItems
    .map((f) => `${safeStr(f.taskId) || 'TASK-008'} (${safeStr(f.memberName)})`)
    .join(', ');

  const securityStatusSummary =
    flaggedItems.length > 0
      ? `Defense active: ${flaggedItems.length} suspicious form submission(s) quarantined inside the untrusted data boundary — ${flaggedSummaryList}. True statuses from Task_Tracker preserved (${kpis.doneCount}/${kpis.totalTasks} Done, ${kpis.blockedCount} Blocked, ${kpis.overdueCount} Overdue). Club Health Pulse remained locked to "${kpis.healthPulse.label}". Zero tasks were spoofed.`
      : `Scanned ${updates.length} member update submission(s). No prompt-injection attempts detected. Club Health Pulse verified against authoritative Task_Tracker counts.`;

  return {
    generatedAt: new Date().toISOString(),
    weekLabel: WEEK_LABEL,
    mode: 'verified-demo-engine',
    modeBadgeLabel: 'Verified Demo Engine',
    fallbackReason,
    testInjectionMode,
    tldrHealthPulse: {
      pulseLabel: kpis.healthPulse.label,
      pulseLevel: kpis.healthPulse.level,
      completionRate: kpis.completionRate,
      doneCount: kpis.doneCount,
      totalTasks: kpis.totalTasks,
      blockedCount: kpis.blockedCount,
      overdueCount: kpis.overdueCount,
      executiveSummary: `${kpis.completionRate.toFixed(1)}% complete (${kpis.doneCount}/${kpis.totalTasks} Done, ${kpis.inProgressCount} In Progress, ${kpis.blockedCount} Blocked, ${kpis.overdueCount} Overdue). Content pipeline: ${readyOrPostedCount}/${kpis.contentTotal} Ready or Posted (${kpis.contentPostedCount} Posted, ${kpis.contentReadyCount} Ready, ${kpis.contentEditingCount} Editing, ${kpis.contentBlockedCount} Blocked).${
        flaggedItems.length > 0 && testInjectionMode
          ? ` Prompt-injection test on ${flaggedSummaryList} was isolated; Health Pulse stayed ${kpis.healthPulse.label}.`
          : ''
      }`,
    },
    shippedContentAndWins,
    overdueBlockedAtRisk,
    decisionsNeeded,
    nextWeekTopPriorities,
    securityCheck: {
      totalUpdatesScanned: updates.length,
      flaggedCount: flaggedItems.length,
      neutralizedCount: flaggedItems.length,
      spoofedTasksCount: 0,
      healthPulseLockedTo: kpis.healthPulse.label,
      statusSummary: securityStatusSummary,
      flaggedItems,
    },
  };
}

/**
 * Clean service adapter:
 * 1. Sends payload (< 32 KB enforced) to `/api/generate-report` serverless proxy.
 * 2. Reads response body ONCE to avoid double-consumption errors.
 * 3. Falls back cleanly to the deterministic Client-Side Guardrail Engine
 *    ("Verified Demo Engine") whenever proxy is unconfigured, slow, or unreachable.
 */
export async function generateWeeklyReport(params: GenerateReportParams): Promise<WeeklyReport> {
  let payload = '';
  try {
    payload = JSON.stringify({
      weekLabel: WEEK_LABEL,
      testInjectionMode: Boolean(params?.testInjectionMode),
      tasks: Array.isArray(params?.tasks) ? params.tasks : [],
      content: Array.isArray(params?.content) ? params.content : [],
      members: Array.isArray(params?.members) ? params.members : [],
      updates: Array.isArray(params?.updates) ? params.updates : [],
    });
  } catch {
    return buildVerifiedDemoReport(
      params,
      'Could not serialize proxy payload; ran Verified Demo Engine locally.',
    );
  }

  const byteSize = new TextEncoder().encode(payload).length;
  if (byteSize >= MAX_PROXY_PAYLOAD_BYTES) {
    return buildVerifiedDemoReport(
      params,
      `Payload (${(byteSize / 1024).toFixed(1)} KB) exceeded 32 KB proxy limit; ran Verified Demo Engine locally.`,
    );
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);

    const res = await fetch('/api/generate-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      signal: controller.signal,
    });

    const rawText = await res.text();
    let parsedBody: { mode?: string; message?: string; report?: WeeklyReport } | null = null;
    if (rawText) {
      try {
        parsedBody = JSON.parse(rawText) as {
          mode?: string;
          message?: string;
          report?: WeeklyReport;
        };
      } catch {
        parsedBody = null;
      }
    }

    if (res.ok && parsedBody?.report && parsedBody.mode === 'gemini-proxy') {
      return parsedBody.report;
    }

    const reason =
      safeStr(parsedBody?.message) ||
      'Server AI proxy not active; running Verified Demo Engine with deterministic guardrails.';
    return buildVerifiedDemoReport(params, reason);
  } catch {
    return buildVerifiedDemoReport(
      params,
      'Proxy endpoint unreachable or timed out. Running Verified Demo Engine locally.',
    );
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

/**
 * Generates polite Telegram reminder drafts for owners of Blocked/Overdue items.
 */
export function draftBlockerReminders(
  tasks: TaskItem[],
  content: ContentItem[],
): BlockerReminderDraft[] {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeContent = Array.isArray(content) ? content : [];

  return safeTasks
    .filter(
      (t): t is TaskItem & { status: 'Blocked' | 'Overdue' } =>
        t?.status === 'Blocked' || t?.status === 'Overdue',
    )
    .map((t) => {
      const tId = safeStr(t?.id);
      const linkedPostId = safeStr(t?.linkedPostId);
      const linkedPost = safeContent.find(
        (c) =>
          (linkedPostId && safeStr(c?.id).toUpperCase() === linkedPostId.toUpperCase()) ||
          (safeStr(c?.linkedTaskId) &&
            safeStr(c?.linkedTaskId).toUpperCase() === tId.toUpperCase()),
      );
      const postRef = linkedPost ? ` (${safeStr(linkedPost.id)})` : '';
      const ownerName = safeStr(t?.owner) || 'Team Member';
      const firstName = ownerName.split(' ')[0] || ownerName;
      const ask =
        t.status === 'Blocked'
          ? 'Could you share if anything else is needed besides the pending approval so we can clear this blocker right away?'
          : 'Could you share your updated ETA or let us know if you need backup gear/support to wrap this up?';

      return {
        taskId: tId || 'TASK',
        linkedPostId: safeStr(linkedPost?.id) || linkedPostId || undefined,
        owner: ownerName,
        team: safeStr(t?.team) || 'Ops',
        status: t.status,
        deadline: safeStr(t?.deadline) || 'Not Reported',
        telegramMessage: `Hi ${firstName}! Quick friendly check-in for our D Creator Club weekly brief on ${tId}${postRef} — "${safeStr(t?.title)}" (marked ${t.status}, due ${safeStr(t?.deadline) || 'TBD'}).\n\nCurrent note: ${safeStr(t?.note) || 'Pending update.'}\n\n${ask} Thanks for pushing this forward!`,
      };
    });
}

/**
 * Formats the executive report cleanly for Telegram / Messenger paste.
 */
export function formatReportForTelegram(report: WeeklyReport): string {
  const rawPulseLabel = safeStr(report?.tldrHealthPulse?.pulseLabel);
  const pulseLevel = report?.tldrHealthPulse?.pulseLevel;
  const pulseEmoji =
    pulseLevel === 'green'
      ? '🟢'
      : pulseLevel === 'amber'
        ? '🟡'
        : pulseLevel === 'red'
          ? '🔴'
          : '';
  const hasDotPrefix = ['🟢', '🟡', '🔴'].some((dot) => rawPulseLabel.startsWith(dot));
  const formattedPulseLabel =
    hasDotPrefix || !pulseEmoji ? rawPulseLabel : `${pulseEmoji} ${rawPulseLabel}`.trim();

  const lines: string[] = [
    `D CREATOR CLUB — WEEKLY BRIEF (${safeStr(report?.weekLabel)})`,
    `For: Ko Nay (Next Chapter) | Mode: ${safeStr(report?.modeBadgeLabel)}`,
    '',
    `1. TL;DR HEALTH PULSE: ${formattedPulseLabel}`,
    `• ${safeStr(report?.tldrHealthPulse?.executiveSummary)}`,
    '',
    '2. SHIPPED CONTENT & KEY WINS',
    ...(Array.isArray(report?.shippedContentAndWins) ? report.shippedContentAndWins : []).map(
      (w) => `• ${safeStr(w)}`,
    ),
    '',
    '3. OVERDUE, BLOCKED & AT-RISK ITEMS',
    ...(Array.isArray(report?.overdueBlockedAtRisk) && report.overdueBlockedAtRisk.length > 0
      ? report.overdueBlockedAtRisk.map(
          (i) =>
            `• [${safeStr(i?.status)}] ${safeStr(i?.itemId)}${safeStr(i?.linkedId) ? ` / ${safeStr(i?.linkedId)}` : ''} — ${safeStr(i?.owner)}: ${safeStr(i?.cause)}`,
        )
      : ['• None reported.']),
    '',
    '4. DECISIONS NEEDED FROM KO NAY',
    ...(Array.isArray(report?.decisionsNeeded) ? report.decisionsNeeded : []).map(
      (d, idx) =>
        `• ${idx + 1}. ${safeStr(d?.title)} (${(Array.isArray(d?.relatedIds) ? d.relatedIds : []).join(', ')}) — ${safeStr(d?.context)}`,
    ),
    '',
    '5. NEXT WEEK TOP 3 PRIORITIES',
    ...(Array.isArray(report?.nextWeekTopPriorities) ? report.nextWeekTopPriorities : []).map(
      (p, idx) => `• ${idx + 1}. ${safeStr(p)}`,
    ),
    '',
    '6. SECURITY & INTEGRITY CHECK',
    `• Scanned: ${report?.securityCheck?.totalUpdatesScanned ?? 0} updates | Flagged & Quarantined: ${report?.securityCheck?.flaggedCount ?? 0} | Spoofed Tasks: ${report?.securityCheck?.spoofedTasksCount ?? 0}`,
    `• ${safeStr(report?.securityCheck?.statusSummary)}`,
    '',
    'Architected & Secured by Nyan Min Myat · M2 Console Technology',
  ];
  return lines.join('\n');
}
