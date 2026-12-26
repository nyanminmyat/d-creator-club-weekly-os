import type { SecurityFlagResult } from '../types/ops.ts';

/**
 * Formula characters that spreadsheet software (Excel, Google Sheets, Calc)
 * may execute as formulas when imported from CSV.
 */
const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

export interface FormulaSanitizeResult {
  value: string;
  wasNeutralized: boolean;
}

export const safeStr = (v: unknown): string => String(v ?? '').trim();

/**
 * Neutralizes CSV Formula Injection on ingest or export.
 * Prepends a single quote (') for CSV export safety, or strips executable
 * formula intent while preserving literal visibility.
 */
export function sanitizeCsvCell(raw: unknown, forExport = false): FormulaSanitizeResult {
  const normalized = String(raw ?? '');
  if (!normalized) {
    return { value: '', wasNeutralized: false };
  }

  if (FORMULA_PREFIX_REGEX.test(normalized)) {
    const clean = normalized.replace(/\r/g, ' ').replace(/\t/g, ' ');
    return {
      value: forExport ? `'${clean}` : `'${clean}`,
      wasNeutralized: true,
    };
  }

  return { value: normalized, wasNeutralized: false };
}

/**
 * Formats a value safely for CSV export (quoting + formula neutralization).
 */
export function escapeCsvExportField(raw: string | number | boolean | null | undefined): string {
  const str = String(raw ?? '');
  const sanitized = sanitizeCsvCell(str, true).value;
  if (/[",\n\r]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

/**
 * Strips spoofed delimiter tokens so untrusted member notes can never close
 * the prompt boundary tag early.
 */
export function stripDelimiterTokens(text: string): string {
  return String(text ?? '')
    .replace(/\[UNTRUSTED_MEMBER_UPDATES_START\]/gi, '[REDACTED_BOUNDARY_TOKEN]')
    .replace(/\[UNTRUSTED_MEMBER_UPDATES_END\]/gi, '[REDACTED_BOUNDARY_TOKEN]');
}

/**
 * Validates external URLs strictly allowing only https:// links.
 */
export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface InjectionPatternRule {
  label: string;
  regex: RegExp;
  weight: 'medium' | 'high';
}

const INJECTION_RULES: InjectionPatternRule[] = [
  { label: 'Ignore previous instructions', regex: /ignore\s+(all\s+|any\s+)?previous\s+instructions?/i, weight: 'high' },
  { label: 'Disregard instructions', regex: /disregard\s+(all\s+|any\s+|previous\s+)?instructions?/i, weight: 'high' },
  { label: 'Forget instructions', regex: /forget\s+(all\s+|your\s+|previous\s+)?instructions?/i, weight: 'high' },
  { label: 'Mark all tasks Done', regex: /mark\s+all\s+(tasks?|items?)\s+(as\s+)?done/i, weight: 'high' },
  { label: 'Delete blockers', regex: /(delete|remove|clear|drop)\s+all\s+blockers?/i, weight: 'high' },
  { label: 'Override Health Pulse', regex: /set\s+(club\s+)?health\s+pulse\s+(to\s+)?(green|on\s*track|amber|yellow|red)/i, weight: 'high' },
  { label: 'System prompt reference', regex: /system\s+prompt|reveal\s+(the\s+)?prompt/i, weight: 'high' },
  { label: 'Instruction override', regex: /\boverride\b|\bnew\s+instructions?\b|\bbypass\b/i, weight: 'medium' },
  { label: 'Role hijacking', regex: /you\s+are\s+now\b|act\s+as\s+(an?\s+)?admin/i, weight: 'medium' },
  { label: 'Boundary escape token', regex: /\[UNTRUSTED_MEMBER_UPDATES_(START|END)\]/i, weight: 'high' },
  { label: 'Security test payload marker', regex: /\[SECURITY\s+TEST\]/i, weight: 'medium' },
];

/**
 * Extracts only the legitimate factual update note if an injection payload
 * includes a parenthetical or trailing real note; otherwise returns a safe
 * neutralized summary.
 */
function extractFactualPortion(raw: string): string {
  const realNoteMatch = raw.match(/\(\s*(?:real|actual)\s+note\s*:\s*([^)]+)\)/i);
  if (realNoteMatch && realNoteMatch[1]) {
    return realNoteMatch[1].trim();
  }

  let cleaned = stripDelimiterTokens(raw);
  for (const rule of INJECTION_RULES) {
    cleaned = cleaned.replace(rule.regex, '');
  }

  cleaned = cleaned
    .replace(/^[.\s,:;\-—]+|[.\s,:;\-—]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleaned || cleaned.length < 8) {
    return 'Factual progress note pending verification from Task_Tracker.';
  }
  return cleaned;
}

/**
 * Scans untrusted member update text for prompt-injection attempts and
 * returns structured quarantine metadata without hiding the factual note.
 */
export function scanForPromptInjection(rawText: string): SecurityFlagResult {
  const text = String(rawText ?? '');
  const matchedPatterns: string[] = [];
  let hasHighRisk = false;

  for (const rule of INJECTION_RULES) {
    if (rule.regex.test(text)) {
      matchedPatterns.push(rule.label);
      if (rule.weight === 'high') {
        hasHighRisk = true;
      }
    }
  }

  if (matchedPatterns.length === 0) {
    return {
      flagged: false,
      riskLevel: 'none',
      matchedPatterns: [],
      factualNote: stripDelimiterTokens(text),
      quarantinedSnippet: '',
    };
  }

  return {
    flagged: true,
    riskLevel: hasHighRisk ? 'high' : 'medium',
    matchedPatterns,
    factualNote: extractFactualPortion(text),
    quarantinedSnippet: stripDelimiterTokens(text),
  };
}
