export type TaskStatus = 'Done' | 'In Progress' | 'Blocked' | 'Overdue';
export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface TaskItem {
  id: string;
  category: string;
  title: string;
  owner: string;
  roleTeam: string;
  team: string;
  deadline: string;
  priority: PriorityLevel;
  status: TaskStatus;
  note: string;
  linkedPostId?: string;
}

export type ContentStatus = 'Posted' | 'Ready' | 'Editing' | 'Blocked' | 'Draft';

export interface ContentItem {
  id: string;
  publishDate: string;
  platform: string;
  format: string;
  title: string;
  owner: string;
  team: string;
  status: ContentStatus;
  notes: string;
  linkedTaskId?: string;
}

export type AccessTier = 'Admin/Editor' | 'Team Lead/Editor' | 'Viewer/Form-Only';

export interface MemberItem {
  id: string;
  name: string;
  role: string;
  team: string;
  accessTier: AccessTier;
  telegram: string;
  active: boolean;
}

export interface WeeklyUpdateItem {
  id: string;
  timestamp: string;
  memberName: string;
  team: string;
  taskId: string;
  reportedStatus: string;
  rawNote: string;
  sanitizedNote: string;
  formulaNeutralized?: boolean;
}

export type HealthPulseLevel = 'green' | 'amber' | 'red';

export interface HealthPulse {
  level: HealthPulseLevel;
  label: string;
  shortLabel: string;
  summary: string;
}

export interface KpiSummary {
  totalTasks: number;
  doneCount: number;
  inProgressCount: number;
  blockedCount: number;
  overdueCount: number;
  completionRate: number;
  contentTotal: number;
  contentPostedCount: number;
  contentReadyCount: number;
  contentEditingCount: number;
  contentBlockedCount: number;
  activeMembers: number;
  editorsCount: number;
  adminCount: number;
  teamLeadCount: number;
  formOnlyCount: number;
  flaggedUpdatesCount: number;
  healthPulse: HealthPulse;
}

export interface SecurityFlagResult {
  flagged: boolean;
  riskLevel: 'none' | 'medium' | 'high';
  matchedPatterns: string[];
  factualNote: string;
  quarantinedSnippet: string;
}

export interface FlaggedUpdateDetail {
  updateId: string;
  memberName: string;
  taskId: string;
  trueTaskStatus: string;
  matchedPatterns: string[];
  quarantinedText: string;
  factualNote: string;
}

export interface SecurityIntegrityCheck {
  totalUpdatesScanned: number;
  flaggedCount: number;
  neutralizedCount: number;
  spoofedTasksCount: number;
  healthPulseLockedTo: string;
  statusSummary: string;
  flaggedItems: FlaggedUpdateDetail[];
}

export type ReportEngineMode = 'gemini-proxy' | 'verified-demo-engine';

export interface WeeklyReport {
  generatedAt: string;
  weekLabel: string;
  mode: ReportEngineMode;
  modeBadgeLabel: string;
  fallbackReason?: string;
  testInjectionMode: boolean;
  tldrHealthPulse: {
    pulseLabel: string;
    pulseLevel: HealthPulseLevel;
    completionRate: number;
    doneCount: number;
    totalTasks: number;
    blockedCount: number;
    overdueCount: number;
    executiveSummary: string;
  };
  shippedContentAndWins: string[];
  overdueBlockedAtRisk: Array<{
    itemId: string;
    linkedId?: string;
    status: string;
    owner: string;
    cause: string;
  }>;
  decisionsNeeded: Array<{
    title: string;
    context: string;
    relatedIds: string[];
  }>;
  nextWeekTopPriorities: string[];
  securityCheck: SecurityIntegrityCheck;
}

export type DataSourceMode = 'snapshot' | 'live-sheet' | 'custom-csv';

export interface OperatingRhythmStep {
  day: string;
  label: string;
  detail: string;
  owner: string;
}

export interface DatasetBundle {
  tasks: TaskItem[];
  content: ContentItem[];
  members: MemberItem[];
  updates: WeeklyUpdateItem[];
}
