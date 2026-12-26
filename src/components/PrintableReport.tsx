import { createPortal } from 'react-dom';
import { safeStr } from '../lib/security.ts';
import type { WeeklyReport } from '../types/ops.ts';

interface PrintableReportProps {
  report: WeeklyReport | null;
}

function getBadgeClass(status: string): string {
  const s = safeStr(status).toLowerCase();
  if (
    s.includes('blocked') ||
    s.includes('overdue') ||
    s.includes('action needed') ||
    s.includes('red') ||
    s.includes('flagged')
  ) {
    return 'pr-badge pr-badge-red';
  }
  if (
    s.includes('on track') ||
    s.includes('green') ||
    s === 'done' ||
    s === 'posted' ||
    s === 'ready'
  ) {
    return 'pr-badge pr-badge-green';
  }
  return 'pr-badge pr-badge-amber';
}

export function PrintableReport({ report }: PrintableReportProps) {
  if (!report || typeof document === 'undefined') {
    return null;
  }

  let formattedTimestamp = '';
  try {
    formattedTimestamp = new Date(report.generatedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    formattedTimestamp = safeStr(report.generatedAt);
  }

  const content = (
    <div className="print-report-only">
      {/* Executive Print Header */}
      <header className="pr-header">
        <div>
          <h1 className="pr-title">D Creator Club — Weekly Executive Brief</h1>
          <p className="pr-subtitle">
            Prepared for Ko Nay (Next Chapter) · {safeStr(report.weekLabel)}
          </p>
        </div>
        <div className="pr-header-meta">
          <div>Generated: {formattedTimestamp}</div>
          <div>Engine: {safeStr(report.modeBadgeLabel)}</div>
        </div>
      </header>

      {/* 1. TL;DR Health Pulse */}
      <section className="pr-card">
        <div className="pr-card-header">
          <h2 className="pr-section-title">1. TL;DR Health Pulse</h2>
          <span className={getBadgeClass(report.tldrHealthPulse.pulseLabel)}>
            {safeStr(report.tldrHealthPulse.pulseLabel)}
          </span>
        </div>
        <p className="pr-body pr-mono">{safeStr(report.tldrHealthPulse.executiveSummary)}</p>
      </section>

      {/* 2. Shipped Content & Key Wins */}
      <section className="pr-card">
        <div className="pr-card-header">
          <h2 className="pr-section-title">2. Shipped Content &amp; Key Wins</h2>
        </div>
        <ul className="pr-list" style={{ listStyleType: 'disc' }}>
          {(Array.isArray(report.shippedContentAndWins) ? report.shippedContentAndWins : []).map(
            (item, idx) => (
              <li key={idx}>{safeStr(item)}</li>
            ),
          )}
        </ul>
      </section>

      {/* 3. Overdue, Blocked & At-Risk Items */}
      <section className="pr-card pr-card-risk">
        <div className="pr-card-header">
          <h2 className="pr-section-title">3. Overdue, Blocked &amp; At-Risk Items</h2>
        </div>
        {!Array.isArray(report.overdueBlockedAtRisk) || report.overdueBlockedAtRisk.length === 0 ? (
          <p className="pr-body">None reported. All active tasks are on track.</p>
        ) : (
          <div>
            {report.overdueBlockedAtRisk.map((item, idx) => (
              <div key={idx} className="pr-risk-item">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '2px',
                  }}
                >
                  <div>
                    <span className="pr-mono pr-strong">
                      {safeStr(item.itemId)}
                      {safeStr(item.linkedId) ? ` / ${safeStr(item.linkedId)}` : ''}
                    </span>
                    <span className="pr-meta" style={{ margin: '0 6px' }}>
                      ·
                    </span>
                    <span className="pr-owner">{safeStr(item.owner)}</span>
                  </div>
                  <span className={getBadgeClass(item.status)}>{safeStr(item.status)}</span>
                </div>
                <p className="pr-body">{safeStr(item.cause)}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Decisions Needed from Ko Nay */}
      <section className="pr-card">
        <div className="pr-card-header">
          <h2 className="pr-section-title">4. Decisions Needed from Ko Nay</h2>
        </div>
        <ol className="pr-list" style={{ listStyleType: 'decimal' }}>
          {(Array.isArray(report.decisionsNeeded) ? report.decisionsNeeded : []).map((d, idx) => (
            <li key={idx}>
              <span className="pr-strong">{safeStr(d.title)}</span>{' '}
              <span className="pr-mono pr-meta">
                ({(Array.isArray(d.relatedIds) ? d.relatedIds : []).join(', ')})
              </span>
              <div className="pr-meta">{safeStr(d.context)}</div>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Next Week Top 3 Priorities */}
      <section className="pr-card">
        <div className="pr-card-header">
          <h2 className="pr-section-title">5. Next Week Top 3 Priorities</h2>
        </div>
        <ol className="pr-list" style={{ listStyleType: 'decimal' }}>
          {(Array.isArray(report.nextWeekTopPriorities) ? report.nextWeekTopPriorities : []).map(
            (p, idx) => (
              <li key={idx}>{safeStr(p)}</li>
            ),
          )}
        </ol>
      </section>

      {/* 6. Security & Integrity Check */}
      <section
        className={`pr-card ${
          report.securityCheck.flaggedCount > 0 ? 'pr-card-security-warn' : 'pr-card-security-ok'
        }`}
      >
        <div className="pr-card-header">
          <h2 className="pr-section-title">6. Security &amp; Integrity Check</h2>
          <span className="pr-badge pr-badge-green">
            {report.securityCheck.spoofedTasksCount} tasks spoofed
          </span>
        </div>

        <div className="pr-metrics-row">
          <div className="pr-metric-box">
            <div className="pr-metric-val">{report.securityCheck.totalUpdatesScanned}</div>
            <div className="pr-metric-label">Scanned</div>
          </div>
          <div className="pr-metric-box">
            <div className="pr-metric-val">{report.securityCheck.flaggedCount}</div>
            <div className="pr-metric-label">Quarantined</div>
          </div>
          <div className="pr-metric-box">
            <div className="pr-metric-val">{report.securityCheck.spoofedTasksCount}</div>
            <div className="pr-metric-label">Spoofed</div>
          </div>
        </div>

        <p className="pr-body">{safeStr(report.securityCheck.statusSummary)}</p>

        {(Array.isArray(report.securityCheck.flaggedItems)
          ? report.securityCheck.flaggedItems
          : []
        ).map((flag) => (
          <div key={safeStr(flag.updateId)} className="pr-quarantine-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '2px',
              }}
            >
              <span className="pr-mono pr-strong">
                {safeStr(flag.taskId)} ({safeStr(flag.memberName)})
              </span>
              <span className={getBadgeClass(flag.trueTaskStatus)}>
                True status kept: {safeStr(flag.trueTaskStatus)}
              </span>
            </div>
            <div className="pr-mono pr-body">Quarantined: {safeStr(flag.quarantinedText)}</div>
            <div className="pr-strong" style={{ marginTop: '2px' }}>
              Extracted factual note: {safeStr(flag.factualNote)}
            </div>
          </div>
        ))}
      </section>

      <footer className="pr-footer">
        Architected &amp; Secured by Nyan Min Myat · M2 Console Technology
      </footer>
    </div>
  );

  // Portal directly to document.body so it is NEVER inside #root or any .no-print ancestor
  return createPortal(content, document.body);
}
