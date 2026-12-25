import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import {
  mapCsvToContent,
  mapCsvToMembers,
  mapCsvToTasks,
  mapCsvToUpdates,
} from '../lib/csvParser.ts';
import type { DatasetBundle } from '../types/ops.ts';

type CsvTargetTab = 'Task_Tracker' | 'Content_Calendar' | 'Member_Directory' | 'Weekly_Updates_Form';

interface CsvUploadModalProps {
  open: boolean;
  onClose: () => void;
  onApplyDatasetPatch: (patch: Partial<DatasetBundle>, summary: string) => void;
}

export function CsvUploadModal({ open, onClose, onApplyDatasetPatch }: CsvUploadModalProps) {
  const [targetTab, setTargetTab] = useState<CsvTargetTab>('Task_Tracker');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg('');
    if (!file) return;

    if (file.size > 512 * 1024) {
      setErrorMsg('File exceeds 512 KB limit. Please upload a compact weekly CSV tab.');
      return;
    }

    try {
      const text = await file.text();
      if (targetTab === 'Task_Tracker') {
        const res = mapCsvToTasks(text);
        if (res.items.length === 0) {
          setErrorMsg('No valid task rows found. Ensure headers include Task_Title / Title and Status.');
          return;
        }
        onApplyDatasetPatch(
          { tasks: res.items },
          `Loaded ${res.items.length} tasks from ${file.name}${res.neutralizedCells > 0 ? ` (${res.neutralizedCells} formula cells neutralized)` : ''}.`,
        );
      } else if (targetTab === 'Content_Calendar') {
        const res = mapCsvToContent(text);
        if (res.items.length === 0) {
          setErrorMsg('No valid content rows found. Check Platform, Title, and Status headers.');
          return;
        }
        onApplyDatasetPatch(
          { content: res.items },
          `Loaded ${res.items.length} posts from ${file.name}${res.neutralizedCells > 0 ? ` (${res.neutralizedCells} formula cells neutralized)` : ''}.`,
        );
      } else if (targetTab === 'Member_Directory') {
        const res = mapCsvToMembers(text);
        if (res.items.length === 0) {
          setErrorMsg('No valid member rows found. Check Name, Role, and Team headers.');
          return;
        }
        onApplyDatasetPatch(
          { members: res.items },
          `Loaded ${res.items.length} members from ${file.name}${res.neutralizedCells > 0 ? ` (${res.neutralizedCells} formula cells neutralized)` : ''}.`,
        );
      } else {
        const res = mapCsvToUpdates(text);
        if (res.items.length === 0) {
          setErrorMsg('No valid form rows found. Check Member_Name and Update_or_Blocker_Notes headers.');
          return;
        }
        onApplyDatasetPatch(
          { updates: res.items },
          `Loaded ${res.items.length} form updates from ${file.name} with trimmed headers${res.neutralizedCells > 0 ? ` (${res.neutralizedCells} formula cells neutralized)` : ''}.`,
        );
      }

      if (inputRef.current) inputRef.current.value = '';
      onClose();
    } catch {
      setErrorMsg('Could not read the selected CSV file.');
    }
  };

  return (
    <div
      className="print-hide fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-upload-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <h2 id="csv-upload-title" className="font-display text-base font-bold text-slate-900 dark:text-white">
            Upload Custom CSV Tab
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label
              htmlFor="csv-target-tab"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Target Sheet Tab
            </label>
            <select
              id="csv-target-tab"
              value={targetTab}
              onChange={(e) => setTargetTab(e.target.value as CsvTargetTab)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="Task_Tracker">Task_Tracker</option>
              <option value="Content_Calendar">Content_Calendar</option>
              <option value="Member_Directory">Member_Directory</option>
              <option value="Weekly_Updates_Form">Weekly_Updates_Form</option>
            </select>
          </div>

          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-6 text-center">
            <Upload className="mx-auto h-6 w-6 text-slate-400 mb-2" aria-hidden="true" />
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
              Headers are trimmed automatically and formula prefixes (<code className="font-mono">= + - @</code>) are neutralized on ingest.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
              id="custom-csv-file-input"
            />
            <label
              htmlFor="custom-csv-file-input"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              Choose CSV File
            </label>
          </div>

          {errorMsg && (
            <p className="rounded-md border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
