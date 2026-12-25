import {
  CheckCircle2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Moon,
  RefreshCw,
  Sun,
  Upload,
} from 'lucide-react';
import { EXTERNAL_LINKS, WEEK_LABEL } from '../data/week1Snapshot.ts';
import { isSafeExternalUrl } from '../lib/security.ts';
import type { DataSourceMode } from '../types/ops.ts';

interface TopBarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  dataSourceMode: DataSourceMode;
  isSyncing: boolean;
  onSelectSnapshot: () => void;
  onSyncLiveSheet: () => void;
  onOpenCsvUpload: () => void;
  lastSyncNote: string;
}

export function TopBar({
  theme,
  onToggleTheme,
  dataSourceMode,
  isSyncing,
  onSelectSnapshot,
  onSyncLiveSheet,
  onOpenCsvUpload,
  lastSyncNote,
}: TopBarProps) {
  const sheetHref = isSafeExternalUrl(EXTERNAL_LINKS.liveSheet) ? EXTERNAL_LINKS.liveSheet : '#';
  const formHref = isSafeExternalUrl(EXTERNAL_LINKS.memberForm) ? EXTERNAL_LINKS.memberForm : '#';

  return (
    <div className="print-hide sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md">
      {/* Row 1: Clean Brand + Quick External Links + Theme Toggle */}
      <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-14">
        <a
          href="#top"
          className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          D Creator Club
        </a>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href={sheetHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Live Google Sheet (Read-Only)</span>
            <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
          </a>

          <a
            href={formHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="hidden md:inline">30-Sec Member Update Form</span>
            <span className="md:hidden">Update Form</span>
            <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Row 2: Contextual workspace bar (hidden cleanly on print) */}
      <div className="border-t border-slate-200/80 dark:border-slate-800/70 bg-slate-50/70 dark:bg-slate-900/40">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-slate-200">AI Weekly OS</span>
            <span aria-hidden="true">·</span>
            <span>Next Chapter by Ko Nay</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono tabular-nums">{WEEK_LABEL}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact segmented data mode pill */}
            <div
              role="group"
              aria-label="Data source mode"
              className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-0.5"
            >
              <button
                type="button"
                onClick={onSelectSnapshot}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dataSourceMode === 'snapshot'
                    ? 'bg-slate-900 text-white dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Database className="h-3 w-3" aria-hidden="true" />
                <span>Sample Snapshot</span>
              </button>
              <button
                type="button"
                onClick={onSyncLiveSheet}
                disabled={isSyncing}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  dataSourceMode === 'live-sheet'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{isSyncing ? 'Syncing…' : 'Sync Live Sheet'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenCsvUpload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3 w-3" aria-hidden="true" />
              <span>Upload CSV</span>
            </button>

            <a
              href={sheetHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex sm:hidden items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3 w-3 text-emerald-500" aria-hidden="true" />
              <span>Sheet</span>
            </a>

            {lastSyncNote && (
              <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 max-w-[240px] truncate" title={lastSyncNote}>
                <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" aria-hidden="true" />
                <span className="truncate">{lastSyncNote}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
