import { Lock, ShieldCheck, X } from 'lucide-react';
import { SYSTEM_INSTRUCTION_POLICY } from '../data/week1Snapshot.ts';

interface SystemPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export function SystemPolicyModal({ open, onClose }: SystemPolicyModalProps) {
  if (!open) return null;

  return (
    <div
      className="print-hide fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h2 id="policy-modal-title" className="font-display text-base font-bold text-slate-900 dark:text-white">
              System Instructions &amp; Security Policy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Verbatim AI System Instruction
            </h3>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
              {SYSTEM_INSTRUCTION_POLICY}
            </pre>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <Lock className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>API Key Boundary</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Zero live API keys in client code or localStorage. Calls route through the server-side{' '}
                <code className="font-mono text-[11px]">/api/generate-report</code> proxy with a strict{' '}
                <span className="font-mono">&lt; 32 KB</span> payload cap and automatic Verified Demo Engine fallback.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>CSV &amp; Rendering Hardening</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                All CSV headers are trimmed automatically. Cells starting with{' '}
                <code className="font-mono text-[11px]">= + - @ \t \r</code> are neutralized against formula injection on ingest and export. All user text is escaped via safe React bindings.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
            >
              Close Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
