import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ClipboardList, Inbox, ShieldAlert, Users } from 'lucide-react';
import { AiWeeklyReportPanel } from './components/AiWeeklyReportPanel.tsx';
import { ContentCalendarTab } from './components/ContentCalendarTab.tsx';
import { CsvUploadModal } from './components/CsvUploadModal.tsx';
import { FormQueueTab } from './components/FormQueueTab.tsx';
import { KpiPulseRow } from './components/KpiPulseRow.tsx';
import { MembersRbacTab } from './components/MembersRbacTab.tsx';
import { PrintableReport } from './components/PrintableReport.tsx';
import { SystemPolicyModal } from './components/SystemPolicyModal.tsx';
import { TaskTrackerTab } from './components/TaskTrackerTab.tsx';
import { Toast, type ToastState } from './components/Toast.tsx';
import { TopBar } from './components/TopBar.tsx';
import { WEEK_1_SNAPSHOT } from './data/week1Snapshot.ts';
import { syncLiveGoogleSheet } from './lib/liveSync.ts';
import { computeKpis } from './lib/metrics.ts';
import { generateWeeklyReport } from './lib/reportAdapter.ts';
import type { DataSourceMode, DatasetBundle, TaskStatus, WeeklyReport } from './types/ops.ts';

type MainTab = 'tasks' | 'content' | 'queue' | 'members';

export default function App() {
  // Default dark mode with localStorage preference sync
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem('dcc-theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('dcc-theme', theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  const [dataset, setDataset] = useState<DatasetBundle>(WEEK_1_SNAPSHOT);
  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>('snapshot');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncNote, setLastSyncNote] = useState('Week 1 Snapshot loaded');

  const [activeTab, setActiveTab] = useState<MainTab>('tasks');
  const [taskFilterKey, setTaskFilterKey] = useState<number>(0);
  const [initialTaskStatus, setInitialTaskStatus] = useState<TaskStatus | 'All'>('All');
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);

  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeReportAction, setActiveReportAction] = useState<'standard' | 'injection-test' | null>(null);

  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, variant: 'success' | 'info' | 'warning' = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, variant });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4800);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const kpis = useMemo(
    () => computeKpis(dataset.tasks, dataset.content, dataset.members, dataset.updates),
    [dataset],
  );

  const handleSelectSnapshot = () => {
    setDataset(WEEK_1_SNAPSHOT);
    setDataSourceMode('snapshot');
    setLastSyncNote('Week 1 Snapshot loaded');
    setReport(null);
    showToast('Switched to embedded Week 1 (Jan 4–10, 2027) snapshot.', 'info');
  };

  const handleSyncLiveSheet = async () => {
    setIsSyncing(true);
    const result = await syncLiveGoogleSheet(dataset);
    setIsSyncing(false);

    if (result.success && result.data) {
      setDataset(result.data);
      setDataSourceMode('live-sheet');
      setLastSyncNote(`Live synced (${result.loadedTabs.length}/4 tabs)`);
      setReport(null);
      showToast(result.message, 'success');
    } else {
      // Non-blocking fallback: keep embedded snapshot active
      setDataSourceMode('snapshot');
      setLastSyncNote('Snapshot active (live sync unavailable)');
      showToast(result.message, 'warning');
    }
  };

  const handleApplyCsvPatch = (patch: Partial<DatasetBundle>, summary: string) => {
    setDataset((prev) => ({
      tasks: patch.tasks ?? prev.tasks,
      content: patch.content ?? prev.content,
      members: patch.members ?? prev.members,
      updates: patch.updates ?? prev.updates,
    }));
    setDataSourceMode('custom-csv');
    setLastSyncNote('Custom CSV imported');
    setReport(null);
    showToast(summary, 'success');
  };

  const runReportGeneration = async (testInjectionMode: boolean): Promise<WeeklyReport | null> => {
    setIsGenerating(true);
    setReportError(null);
    setActiveReportAction(testInjectionMode ? 'injection-test' : 'standard');
    try {
      const result = await generateWeeklyReport({
        tasks: dataset.tasks,
        content: dataset.content,
        members: dataset.members,
        updates: dataset.updates,
        testInjectionMode,
      });
      setReport(result);
      showToast(
        testInjectionMode
          ? `Injection defense verified: ${result.securityCheck.flaggedCount} quarantined, ${result.securityCheck.spoofedTasksCount} spoofed (${result.modeBadgeLabel}).`
          : `Weekly executive brief generated via ${result.modeBadgeLabel}.`,
        result.securityCheck.flaggedCount > 0 && testInjectionMode ? 'success' : 'info',
      );
      return result;
    } catch (err) {
      console.error('Report generation failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      setReportError(message || 'Unable to generate weekly brief.');
      showToast(`Report generation failed: ${message}`, 'warning');
      return null;
    } finally {
      setIsGenerating(false);
      setActiveReportAction(null);
    }
  };

  const handleExportPdf = async () => {
    let targetReport = report;
    if (!targetReport) {
      targetReport = await runReportGeneration(false);
      if (!targetReport) return;
    }
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 100);
    });
  };

  const handleJumpToPost = (postId: string) => {
    setHighlightedPostId(postId);
    setActiveTab('content');
  };

  const handleJumpToTask = (_taskId: string) => {
    setInitialTaskStatus('All');
    setTaskFilterKey((k) => k + 1);
    setActiveTab('tasks');
  };

  const handleJumpToRisk = () => {
    if (kpis.overdueCount === 0 && kpis.blockedCount > 0) {
      setInitialTaskStatus('Blocked');
    } else if (kpis.blockedCount === 0 && kpis.overdueCount > 0) {
      setInitialTaskStatus('Overdue');
    } else {
      setInitialTaskStatus('All');
    }
    setTaskFilterKey((k) => k + 1);
    setActiveTab('tasks');
  };

  const mainTabs: Array<{ id: MainTab; label: string; count: number; icon: React.ReactNode; alert?: boolean }> = [
    {
      id: 'tasks',
      label: 'Task Tracker',
      count: dataset.tasks.length,
      icon: <ClipboardList className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'content',
      label: 'Content Calendar',
      count: dataset.content.length,
      icon: <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'queue',
      label: 'Member Form Queue',
      count: dataset.updates.length,
      icon:
        kpis.flaggedUpdatesCount > 0 ? (
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-500" aria-hidden="true" />
        ) : (
          <Inbox className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ),
      alert: kpis.flaggedUpdatesCount > 0,
    },
    {
      id: 'members',
      label: '20+ Members & RBAC',
      count: dataset.members.length,
      icon: <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <>
      <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <TopBar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        dataSourceMode={dataSourceMode}
        isSyncing={isSyncing}
        onSelectSnapshot={handleSelectSnapshot}
        onSyncLiveSheet={handleSyncLiveSheet}
        onOpenCsvUpload={() => setCsvModalOpen(true)}
        lastSyncNote={lastSyncNote}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Top KPI Pulse Row */}
        <KpiPulseRow
          kpis={kpis}
          onJumpToRisk={handleJumpToRisk}
          onJumpToSecurity={() => setActiveTab('queue')}
        />

        {/* Single-Screen Split Command Center */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Main Left/Center Panel (7–8 cols) */}
          <section
            aria-label="Operations Workspace"
            className="print-hide xl:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden"
          >
            {/* 4 Clean Tabs */}
            <div className="border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 pt-3">
              <div
                role="tablist"
                aria-label="Operations views"
                className="flex items-center gap-1 overflow-x-auto pb-3"
              >
                {mainTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          tab.alert
                            ? 'text-rose-500 dark:text-rose-400'
                            : isActive
                              ? 'opacity-80'
                              : 'opacity-60'
                        }`}
                      >
                        {tab.count}
                        {tab.alert ? ` (${kpis.flaggedUpdatesCount}!)` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Tab Content */}
            <div className="p-4 sm:p-5">
              {activeTab === 'tasks' && (
                <TaskTrackerTab
                  key={taskFilterKey}
                  tasks={dataset.tasks}
                  initialStatusFilter={initialTaskStatus}
                  onJumpToPost={handleJumpToPost}
                  onExportToast={(msg) => showToast(msg, 'success')}
                />
              )}
              {activeTab === 'content' && (
                <ContentCalendarTab
                  content={dataset.content}
                  tasks={dataset.tasks}
                  highlightedPostId={highlightedPostId}
                  onJumpToTask={handleJumpToTask}
                />
              )}
              {activeTab === 'queue' && (
                <FormQueueTab
                  updates={dataset.updates}
                  tasks={dataset.tasks}
                  onRunInjectionTest={() => runReportGeneration(true)}
                />
              )}
              {activeTab === 'members' && <MembersRbacTab members={dataset.members} />}
            </div>
          </section>

          {/* Right/Bottom Panel: AI Weekly Report for Ko Nay (4 cols) */}
          <div className="xl:col-span-4 xl:sticky xl:top-[116px]">
            <AiWeeklyReportPanel
              tasks={dataset.tasks}
              content={dataset.content}
              report={report}
              reportError={reportError}
              isGenerating={isGenerating}
              activeAction={activeReportAction}
              onGenerateReport={() => {
                void runReportGeneration(false);
              }}
              onTestInjectionDefense={() => {
                void runReportGeneration(true);
              }}
              onExportPdf={() => {
                void handleExportPdf();
              }}
              onOpenPolicyModal={() => setPolicyModalOpen(true)}
              onToast={showToast}
            />
          </div>
        </div>
      </main>

      {/* Subtle footer attribution only */}
      <footer className="print-hide border-t border-slate-200/80 dark:border-slate-800/70 py-4 px-4 text-center">
        <p className="text-[11px] text-slate-500 dark:text-slate-500">
          Architected &amp; Secured by Nyan Min Myat · M2 Console Technology
        </p>
      </footer>

      <SystemPolicyModal open={policyModalOpen} onClose={() => setPolicyModalOpen(false)} />
      <CsvUploadModal
        open={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        onApplyDatasetPatch={handleApplyCsvPatch}
      />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
      <PrintableReport report={report} />
    </>
  );
}
