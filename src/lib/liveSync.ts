import { SPREADSHEET_ID } from '../data/week1Snapshot.ts';
import type { DatasetBundle } from '../types/ops.ts';
import {
  mapCsvToContent,
  mapCsvToMembers,
  mapCsvToTasks,
  mapCsvToUpdates,
} from './csvParser.ts';

export interface LiveSyncResult {
  success: boolean;
  data?: DatasetBundle;
  loadedTabs: string[];
  neutralizedCells: number;
  message: string;
}

const SHEET_TABS = [
  'Task_Tracker',
  'Content_Calendar',
  'Member_Directory',
  'Weekly_Updates_Form',
] as const;

function buildGvizCsvUrl(sheetName: string): string {
  return `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
}

async function fetchTabCsv(tabName: string, timeoutMs = 8000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(buildGvizCsvUrl(tabName), {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'text/csv,text/plain,*/*' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} on ${tabName}`);
    }
    const text = await res.text();
    if (!text.trim() || text.trim().startsWith('<!DOCTYPE html')) {
      throw new Error(`Non-CSV response on ${tabName}`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Attempts to sync all 4 public Google Sheet tabs via Google Visualization CSV endpoints.
 * Falls back cleanly without throwing so the embedded snapshot remains active on error.
 */
export async function syncLiveGoogleSheet(fallback: DatasetBundle): Promise<LiveSyncResult> {
  const settled = await Promise.allSettled(SHEET_TABS.map((tab) => fetchTabCsv(tab)));

  const loadedTabs: string[] = [];
  let neutralizedCells = 0;

  let tasks = fallback.tasks;
  let content = fallback.content;
  let members = fallback.members;
  let updates = fallback.updates;

  const errors: string[] = [];

  settled.forEach((result, idx) => {
    const tabName = SHEET_TABS[idx];
    if (result.status === 'fulfilled') {
      try {
        if (tabName === 'Task_Tracker') {
          const parsed = mapCsvToTasks(result.value);
          if (parsed.items.length > 0) {
            tasks = parsed.items;
            neutralizedCells += parsed.neutralizedCells;
            loadedTabs.push(tabName);
          }
        } else if (tabName === 'Content_Calendar') {
          const parsed = mapCsvToContent(result.value);
          if (parsed.items.length > 0) {
            content = parsed.items;
            neutralizedCells += parsed.neutralizedCells;
            loadedTabs.push(tabName);
          }
        } else if (tabName === 'Member_Directory') {
          const parsed = mapCsvToMembers(result.value);
          if (parsed.items.length > 0) {
            members = parsed.items;
            neutralizedCells += parsed.neutralizedCells;
            loadedTabs.push(tabName);
          }
        } else if (tabName === 'Weekly_Updates_Form') {
          const parsed = mapCsvToUpdates(result.value);
          if (parsed.items.length > 0) {
            updates = parsed.items;
            neutralizedCells += parsed.neutralizedCells;
            loadedTabs.push(tabName);
          }
        }
      } catch (err) {
        errors.push(`${tabName}: ${err instanceof Error ? err.message : 'parse error'}`);
      }
    } else {
      errors.push(`${tabName}: ${result.reason instanceof Error ? result.reason.message : 'fetch blocked'}`);
    }
  });

  if (loadedTabs.length === 0) {
    return {
      success: false,
      loadedTabs: [],
      neutralizedCells: 0,
      message:
        'Live Google Sheet CSV could not be reached (CORS or network restriction). Embedded Week 1 snapshot stays active.',
    };
  }

  return {
    success: true,
    data: { tasks, content, members, updates },
    loadedTabs,
    neutralizedCells,
    message:
      errors.length > 0
        ? `Synced ${loadedTabs.length}/4 live tabs (${loadedTabs.join(', ')}). Remaining tabs kept on snapshot.`
        : `Synced all 4 live Google Sheet tabs with trimmed headers${
            neutralizedCells > 0 ? ` (${neutralizedCells} formula cells neutralized)` : ''
          }.`,
  };
}
