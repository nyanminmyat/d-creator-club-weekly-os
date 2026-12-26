import type {
  AccessTier,
  ContentItem,
  ContentStatus,
  MemberItem,
  PriorityLevel,
  TaskItem,
  TaskStatus,
  WeeklyUpdateItem,
} from '../types/ops.ts';
import { escapeCsvExportField, safeStr, sanitizeCsvCell } from './security.ts';

export interface ParsedCsvTable {
  headers: string[];
  rows: Array<Record<string, string>>;
  neutralizedCells: number;
}

/**
 * RFC-4180 compliant CSV parser with mandatory header `.trim()`
 * and formula-injection neutralization on every ingested cell.
 */
export function parseCsv(csvText: string): ParsedCsvTable {
  const input = String(csvText ?? '').replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let currentField = '';
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField);
      records.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    records.push(currentRow);
  }

  const nonEmptyRecords = records.filter((row) => row.some((cell) => safeStr(cell) !== ''));
  if (nonEmptyRecords.length === 0) {
    return { headers: [], rows: [], neutralizedCells: 0 };
  }

  // CRITICAL: always .trim() headers to handle leading/trailing spaces
  const headers = nonEmptyRecords[0].map((h) => safeStr(h));
  let neutralizedCells = 0;
  const rows: Array<Record<string, string>> = [];

  for (let r = 1; r < nonEmptyRecords.length; r++) {
    const rawRow = nonEmptyRecords[r];
    const rowObj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const header = headers[c];
      if (!header) continue;
      const sanitized = sanitizeCsvCell(safeStr(rawRow[c]));
      if (sanitized.wasNeutralized) {
        neutralizedCells++;
      }
      rowObj[header] = sanitized.value;
    }
    rows.push(rowObj);
  }

  return { headers, rows, neutralizedCells };
}

function pickField(
  row: Record<string, string>,
  aliases: string[],
  fallback = '',
  substringHints: string[] = [],
): string {
  const lowerMap = new Map<string, string>();
  const entries: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(row ?? {})) {
    const cleanKey = safeStr(k).toLowerCase();
    const cleanVal = safeStr(v);
    lowerMap.set(cleanKey, cleanVal);
    entries.push([cleanKey, cleanVal]);
  }
  for (const alias of aliases) {
    const val = lowerMap.get(safeStr(alias).toLowerCase());
    if (val) {
      return val;
    }
  }
  for (const hint of substringHints) {
    const needle = safeStr(hint).toLowerCase();
    const match = entries.find(([key, val]) => needle && key.includes(needle) && val !== '');
    if (match) {
      return match[1];
    }
  }
  return fallback;
}

function normalizeTaskStatus(raw: unknown): TaskStatus {
  const s = safeStr(raw).toLowerCase();
  if (s.includes('done') || s.includes('complete')) return 'Done';
  if (s.includes('block')) return 'Blocked';
  if (s.includes('overdue') || s.includes('late') || s.includes('missed')) return 'Overdue';
  return 'In Progress';
}

function normalizePriority(raw: unknown): PriorityLevel {
  const s = safeStr(raw).toLowerCase();
  if (s.includes('high') || s.includes('urgent') || s.includes('p1')) return 'High';
  if (s.includes('low') || s.includes('p3')) return 'Low';
  return 'Medium';
}

function normalizeContentStatus(raw: unknown): ContentStatus {
  const s = safeStr(raw).toLowerCase();
  if (s.includes('posted') || s.includes('published') || s.includes('live')) return 'Posted';
  if (s.includes('ready') || s.includes('queued')) return 'Ready';
  if (s.includes('block')) return 'Blocked';
  if (s.includes('edit') || s.includes('review')) return 'Editing';
  return 'Draft';
}

function normalizeAccessTier(raw: unknown, role: unknown = ''): AccessTier {
  const combined = `${safeStr(raw)} ${safeStr(role)}`.toLowerCase();
  if (combined.includes('admin') || combined.includes('president')) return 'Admin/Editor';
  if (combined.includes('lead') || combined.includes('team lead/editor')) return 'Team Lead/Editor';
  return 'Viewer/Form-Only';
}

export function mapCsvToTasks(csvText: string): { items: TaskItem[]; neutralizedCells: number } {
  const parsed = parseCsv(csvText);
  const items: TaskItem[] = parsed.rows.map((row, idx) => {
    const ownerRaw = pickField(row, ['Owner', 'Assignee', 'Member', 'Assigned_To'], 'Not Reported');
    const explicitRoleTeam = pickField(row, ['Role_Team', 'Role / Team'], '');
    const roleOnly = pickField(row, ['Role', 'Owner_Role'], '');
    const teamExplicit = pickField(row, ['Team', 'Track', 'Department'], '');
    const teamRaw = teamExplicit || (explicitRoleTeam || roleOnly).split(',').pop()?.trim() || 'Ops';
    const roleTeamRaw =
      explicitRoleTeam ||
      (roleOnly && teamExplicit
        ? roleOnly.toLowerCase().includes(teamExplicit.toLowerCase())
          ? roleOnly
          : `${roleOnly}, ${teamExplicit}`
        : roleOnly || teamExplicit || 'Member');
    const note = pickField(row, ['Notes', 'Note', 'Blocker_Notes', 'Update_Notes', 'Comments'], '');
    const title = pickField(
      row,
      ['Task_Name', 'Task_Title', 'Title', 'Task', 'Description', 'Deliverable'],
      `Task ${idx + 1}`,
      ['task_name', 'task_title', 'deliverable', 'description'],
    );
    const linkedPostMatch = `${title} ${note}`.match(/POST-\d+/i);

    return {
      id: pickField(row, ['Task_ID', 'ID', 'Code'], `TASK-${String(idx + 1).padStart(3, '0')}`),
      category: pickField(row, ['Category', 'Workstream', 'Type'], 'Ops'),
      title,
      owner: ownerRaw,
      roleTeam: roleTeamRaw,
      team: teamRaw,
      deadline: pickField(row, ['Deadline', 'Due_Date', 'Due', 'Target_Date'], 'Not Reported'),
      priority: normalizePriority(pickField(row, ['Priority', 'Severity'], 'Medium')),
      status: normalizeTaskStatus(pickField(row, ['Status', 'State'], 'In Progress')),
      note,
      linkedPostId: linkedPostMatch ? linkedPostMatch[0].toUpperCase() : undefined,
    };
  });

  return { items: items.filter((item) => safeStr(item?.title) !== ''), neutralizedCells: parsed.neutralizedCells };
}

export function mapCsvToContent(csvText: string): { items: ContentItem[]; neutralizedCells: number } {
  const parsed = parseCsv(csvText);
  const items: ContentItem[] = parsed.rows.map((row, idx) => {
    const notes = pickField(
      row,
      ['Notes', 'Metrics', 'Notes_or_Metrics', 'Status_Notes', 'Comments', 'Performance_Notes'],
      '',
      ['notes', 'metric'],
    );
    const title = pickField(
      row,
      [
        'Topic_or_Hook',
        'Topic / Hook',
        'Hook_or_Topic',
        'Topic',
        'Title',
        'Post_Title',
        'Content_Title',
        'Hook',
      ],
      `Post ${idx + 1}`,
      ['topic_or_hook', 'topic', 'hook', 'title'],
    );
    const linkedTaskMatch = `${title} ${notes}`.match(/TASK-\d+/i);

    return {
      id: pickField(row, ['Post_ID', 'ID', 'Content_ID'], `POST-${String(idx + 1).padStart(3, '0')}`),
      publishDate: pickField(row, ['Publish_Date', 'Date', 'Scheduled_Date', 'Slot'], 'Not Reported'),
      export function mapCsvToMembers(csvText: string): { items: MemberItem[]; neutralizedCells: number } {
  const parsed = parseCsv(csvText);
  const items: MemberItem[] = parsed.rows.map((row, idx) => {
    const role = pickField(row, ['Role', 'Position', 'Title'], 'Member');
    const accessRaw = pickField(
      row,
      ['Access_Level', 'Access_Tier', 'RBAC', 'Permission', 'Sheet_Access', 'Access'],
      '',
    );
    const statusRaw = pickField(row, ['Active_Status', 'Status', 'Active'], 'Active').toLowerCase();

    return {
      id: pickField(row, ['Member_ID', 'ID', 'No'], `M-${String(idx + 1).padStart(2, '0')}`),
      name: pickField(row, ['Member_Name', 'Name', 'Full_Name'], `Member ${idx + 1}`),
      role,
      team: pickField(row, ['Team', 'Squad', 'Department'], 'Ops'),
      accessTier: normalizeAccessTier(accessRaw, role),
      telegram: pickField(
        row,
        ['Contact_Handle', 'Telegram', 'Telegram_Handle', 'Handle', 'Contact'],
        'Not Reported',
      ),
      active: !statusRaw.includes('inactive'),
    };
  });

  return { items: items.filter((item) => safeStr(item?.name) !== ''), neutralizedCells: parsed.neutralizedCells };
}

    return {
      id: pickField(row, ['Member_ID', 'ID', 'No'], `M-${String(idx + 1).padStart(2, '0')}`),
      name: pickField(row, ['Member_Name', 'Name', 'Full_Name'], `Member ${idx + 1}`),
      role,
      team: pickField(row, ['Team', 'Squad', 'Department'], 'Ops'),
      accessTier: normalizeAccessTier(accessRaw, role),
      telegram: pickField(row, ['Telegram', 'Telegram_Handle', 'Handle', 'Contact'], 'Not Reported'),
      active: !statusRaw.includes('inactive'),
    };
  });

  return { items: items.filter((item) => safeStr(item?.name) !== ''), neutralizedCells: parsed.neutralizedCells };
}

export function mapCsvToUpdates(csvText: string): { items: WeeklyUpdateItem[]; neutralizedCells: number } {
  const parsed = parseCsv(csvText);
  const items: WeeklyUpdateItem[] = parsed.rows.map((row, idx) => {
    const rawNote = pickField(
      row,
      ['Update_or_Blocker_Notes', 'Update_Notes', 'Notes', 'Blocker_Notes', 'Update', 'Message'],
      '',
      ['update_or_blocker', 'blocker_notes', 'update_notes', 'note'],
    );
    const sanitized = sanitizeCsvCell(rawNote);
    let taskId = pickField(
      row,
      [
        'Item_ID (Task or Post ID)',
        'Item_ID',
        'Task_ID',
        'Related_Task',
        'Task',
        'Post_ID',
      ],
      '',
      ['item_id', 'task or post id', 'task_id', 'post_id'],
    );

    if (!taskId) {
      const idMatch = `${Object.values(row).join(' ')} ${rawNote}`.match(/\b(TASK|POST)-\d+\b/i);
      taskId = idMatch ? idMatch[0].toUpperCase() : 'Not Reported';
    }

    return {
      id: pickField(row, ['Submission_ID', 'ID'], `UPD-${String(idx + 1).padStart(3, '0')}`),
      timestamp: pickField(row, ['Timestamp', 'Submitted_At', 'Date'], 'Not Reported'),
      memberName: pickField(row, ['Member_Name', 'Name', 'Submitted_By'], 'Unknown', ['member_name']),
      team: pickField(row, ['Team', 'Department'], 'Not Reported', ['team']),
      taskId,
      reportedStatus: pickField(row, ['Status', 'Current_Status', 'Reported_Status'], 'In Progress', ['status']),
      rawNote,
      sanitizedNote: sanitized.value,
      formulaNeutralized: sanitized.wasNeutralized,
    };
  });

  return { items: items.filter((item) => safeStr(item?.memberName) !== ''), neutralizedCells: parsed.neutralizedCells };
}

/**
 * Generates a formula-safe downloadable CSV string.
 */
export function buildSafeCsvExport(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): string {
  const headerLine = headers.map((h) => escapeCsvExportField(h.trim())).join(',');
  const bodyLines = rows.map((row) => row.map((cell) => escapeCsvExportField(cell)).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}
