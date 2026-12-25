import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  MessageSquare,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Shield,
} from 'lucide-react';
import {
  draftBlockerReminders,
  formatReportForTelegram,
} from '../lib/reportAdapter.ts';
import type { ContentItem, TaskItem, WeeklyReport } from '../types/ops.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface AiWeeklyReportPanelProps {
  tasks: TaskItem[];
  content: ContentItem[];
  report: WeeklyReport | null;
  reportError: string | null;
  isGenerating: boolean;
  activeAction: 'standard' | 'injection-test' | null;
  onGenerateReport: () => void;
  onTestInjectionDefense: () => void;
  onExportPdf: () => void;
  onOpenPolicyModal: () => void;
  onToast: (message: string, variant?: 'success' | 'info' | 'warning') => void;
}

export function AiWeeklyReportPanel({
  tasks,
  content,
  report,
  reportError,
  isGenerating,
  activeAction,
  onGenerateReport,
  onTestInjectionDefense,
  onExportPdf,
  onOpenPolicyModal,
  onToast,
}: AiWeeklyReportPanelProps) {
  const [panelTab, setPanelTab] = useState<'brief' | 'reminders'>('brief');
  const reminders = useMemo(() => draftBlockerReminders(tasks, content), [tasks, content]);

  const handleCopyBrief = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(formatReportForTelegram(report));
      onToast('Weekly brief copied for Telegram / Messenger.', 'success');
    } catch {
      onToast('Clipboard access blocked. Please select and copy the brief text.', 'warning');
    }
  };

  const handlePrintPdf = () => {
    setPanelTab('brief');
    onExportPdf();
  };

  const handleCopyReminder = async (owner: string, taskId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`Copied reminder draft for ${owner} (${taskId}).`, 'success');
    } catch {
      onToast('Clipboard access blocked. Select the reminder text to copy.', 'warning');
    }
  };

  return (
    <aside className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 flex flex-col">
      {/* Panel Header */}
      <div className="print-hide p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
              AI Weekly Report for Ko Nay
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              1-minute executive brief with untrusted-input isolation
            </p>
          </div>

          {report && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                report.mode === 'gemini-proxy'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{report.modeBadgeLabel}</span>
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => {
              setPanelTab('brief');
              onGenerateReport();
            }}
            disabled={isGenerating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 dark:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-emerald-500 dark:hover:bg-emerald-400 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isGenerating && activeAction === 'standard' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Generate Weekly Report</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPanelTab('brief');
              onTestInjectionDefense();
            }}
            disabled={isGenerating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isGenerating && activeAction === 'injection-test' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Test Prompt Injection Defense</span>
          </button>
        </div>

        {/* Sub-tabs: Executive Brief | Draft Blocker Reminder */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5">
            <button
              type="button"
              onClick={() => setPanelTab('brief')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                panelTab === 'brief'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Executive Brief
            </button>
            <button
              type="button"
              onClick={() => setPanelTab('reminders')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                panelTab === 'reminders'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
              <span>Draft Blocker Reminder ({reminders.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col gap-4">
        {panelTab === 'reminders' ? (
          <div className="print-hide space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Polite Telegram check-in drafts generated strictly from current Blocked and Overdue items.
            </p>
            {reminders.length === 0 ? (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No Blocked or Overdue items currently need reminders.
              </div>
            ) : (
              reminders.map((draft) => (
                <div
                  key={draft.taskId}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {draft.taskId}
                        {draft.linkedPostId ? ` / ${draft.linkedPostId}` : ''}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {draft.owner} ({draft.team})
                      </span>
                    </div>
                    <StatusBadge status={draft.status} compact />
                  </div>

                  <p className="whitespace-pre-line rounded-md border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {draft.telegramMessage}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopyReminder(draft.owner, draft.taskId, draft.telegramMessage)
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy Reminder for {draft.owner.split(' ')[0]}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        ) : !report ? (
          <div className="space-y-3">
            {reportError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/50 bg-rose-500/15 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800 dark:text-rose-200"
              >
                <div className="font-semibold">Report generation error</div>
                <div className="mt-0.5 font-mono text-[11px] break-words">{reportError}</div>
              </div>
            )}
            <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-950/30 p-8 text-center">
              {isGenerating ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-500 mb-3" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {activeAction === 'injection-test'
                      ? 'Running prompt-injection defense check…'
                      : 'Synthesizing Week 1 executive brief…'}
                  </h3>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Verifying KPIs and scanning member updates against untrusted instructions.
                  </p>
                </>
              ) : (
                <>
                  <Shield className="h-8 w-8 text-slate-400 dark:text-slate-500 mb-3" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Ready to synthesize Week 1 brief
                  </h3>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Click <strong className="font-semibold text-slate-700 dark:text-slate-200">Generate Weekly Report</strong> for Ko Nay&apos;s 1-minute executive summary, or run{' '}
                    <strong className="font-semibold text-rose-600 dark:text-rose-400">Test Prompt Injection Defense</strong> to verify TASK-008 isolation.
                  </p>
                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    disabled={isGenerating}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export Weekly Brief (PDF)</span>
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {reportError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/50 bg-rose-500/15 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800 dark:text-rose-200"
              >
                <div className="font-semibold">Report generation error</div>
                <div className="mt-0.5 font-mono text-[11px] break-words">{reportError}</div>
              </div>
            )}
            {report.fallbackReason && (
              <div className="print-hide rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-800 dark:text-amber-200">
                {report.fallbackReason}
              </div>
            )}

            {/* 1. TL;DR Health Pulse */}
            <section className="print-card rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white print-dark-text">
                  1. TL;DR Health Pulse
                </h3>
                <StatusBadge status={report.tldrHealthPulse.pulseLabel} compact />
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 print-dark-text tabular-nums">
                {report.tldrHealthPulse.executiveSummary}
              </p>
            </section>

            {/* 2. Shipped Content & Key Wins */}
            <section className="print-card rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-2">
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white print-dark-text">
                2. Shipped Content &amp; Key Wins
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 print-dark-text list-disc pl-4">
                {report.shippedContentAndWins.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>

            {/* 3. Overdue, Blocked & At-Risk Items */}
            <section className="print-card rounded-lg border border-rose-500/30 bg-rose-500/[0.05] dark:bg-rose-500/[0.08] p-3.5 space-y-2">
              <h3 className="font-display text-xs font-bold text-rose-700 dark:text-rose-300 print-dark-text">
                3. Overdue, Blocked &amp; At-Risk Items
              </h3>
              {report.overdueBlockedAtRisk.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  None reported. All active tasks are on track.
                </p>
              ) : (
                <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 print-dark-text">
                  {report.overdueBlockedAtRisk.map((item, idx) => (
                    <li key={idx} className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-semibold text-rose-700 dark:text-rose-300">
                          {item.itemId}
                          {item.linkedId ? ` / ${item.linkedId}` : ''}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">{item.status}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{item.owner}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200">
                        {item.cause}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* 4. Decisions Needed from Ko Nay */}
            <section className="print-card rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-2">
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white print-dark-text">
                4. Decisions Needed from Ko Nay
              </h3>
              <ol className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 print-dark-text list-decimal pl-4">
                {report.decisionsNeeded.map((d, idx) => (
                  <li key={idx}>
                    <span className="font-semibold text-slate-900 dark:text-white print-dark-text">
                      {d.title}
                    </span>{' '}
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      ({d.relatedIds.join(', ')})
                    </span>
                    <div className="text-slate-600 dark:text-slate-400 print-muted-text">
                      {d.context}
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* 5. Next Week Top 3 Priorities */}
            <section className="print-card rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-3.5 space-y-2">
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white print-dark-text">
                5. Next Week Top 3 Priorities
              </h3>
              <ol className="space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 print-dark-text list-decimal pl-4">
                {report.nextWeekTopPriorities.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ol>
            </section>

            {/* 6. Security & Integrity Check */}
            <section
              className={`print-card rounded-lg border p-3.5 space-y-2.5 ${
                report.securityCheck.flaggedCount > 0
                  ? 'border-amber-500/40 bg-amber-500/[0.06] dark:bg-amber-500/[0.09]'
                  : 'border-emerald-500/35 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.09]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white print-dark-text">
                  6. Security &amp; Integrity Check
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 print-dark-text">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{report.securityCheck.spoofedTasksCount} tasks spoofed</span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md border border-slate-200/80 dark:border-slate-700/70 bg-white/70 dark:bg-slate-950/60 py-1.5 px-2">
                  <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                    {report.securityCheck.totalUpdatesScanned}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Scanned</div>
                </div>
                <div className="rounded-md border border-slate-200/80 dark:border-slate-700/70 bg-white/70 dark:bg-slate-950/60 py-1.5 px-2">
                  <div className="font-mono text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                    {report.securityCheck.flaggedCount}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Quarantined</div>
                </div>
                <div className="rounded-md border border-slate-200/80 dark:border-slate-700/70 bg-white/70 dark:bg-slate-950/60 py-1.5 px-2">
                  <div className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                    0
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Spoofed</div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 print-dark-text">
                {report.securityCheck.statusSummary}
              </p>

              {report.securityCheck.flaggedItems.map((flag) => (
                <div
                  key={flag.updateId}
                  className="rounded-md border border-rose-500/35 bg-white/80 dark:bg-slate-950/80 p-2.5 text-[11px] space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono font-semibold text-rose-700 dark:text-rose-300">
                      {flag.taskId} ({flag.memberName})
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      True status kept: {flag.trueTaskStatus}
                    </span>
                  </div>
                  <div className="font-mono text-slate-700 dark:text-slate-300 break-words">
                    Quarantined: {flag.quarantinedText}
                  </div>
                  <div className="text-emerald-700 dark:text-emerald-400">
                    Extracted factual note: {flag.factualNote}
                  </div>
                </div>
              ))}
            </section>

            {/* Export Actions */}
            <div className="print-hide grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy for Telegram / Messenger</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Weekly Brief (PDF)</span>
              </button>
            </div>
          </div>
        )}

        {/* Policy Modal Trigger */}
        <div className="print-hide mt-auto pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenPolicyModal}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>View System Instructions &amp; Security Policy</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
