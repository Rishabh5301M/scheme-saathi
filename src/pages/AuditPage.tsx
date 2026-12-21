import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { tamperAuditEntryDemo, verifyAuditChain } from '../engine/audit';
import { formatINR } from '../engine/format';
import {
  formatAuditDisplayText,
  formatFieldLabel,
  formatFieldValue,
  formatOutcomeLabel,
} from '../utils/labels';
import type { AuditVerificationResult } from '../engine/types';
import { useAppStore } from '../store/useAppStore';

export function AuditPage() {
  const { t } = useTranslation();
  const auditLog = useAppStore((s) => s.auditLog);
  const auditBackup = useAppStore((s) => s.auditBackupBeforeTamper);
  const disputes = useAppStore((s) => s.disputes);
  const setAuditLogRaw = useAppStore((s) => s.setAuditLogRaw);
  const restoreAuditBackup = useAppStore((s) => s.restoreAuditBackup);
  const showToast = useAppStore((s) => s.showToast);

  const [verification, setVerification] = useState<AuditVerificationResult | null>(null);

  const handleVerify = async () => {
    const res = await verifyAuditChain(auditLog);
    setVerification(res);
  };

  const handleTamperDemo = async () => {
    if (auditLog.length === 0) return;
    const backup = auditBackup ?? auditLog;
    const tampered = tamperAuditEntryDemo(auditLog);
    setAuditLogRaw(tampered, backup);
    const res = await verifyAuditChain(tampered);
    setVerification(res);
    showToast(t('audit.tamperBtn'));
  };

  const handleRestore = async () => {
    restoreAuditBackup();
    const restored = useAppStore.getState().auditLog;
    const res = await verifyAuditChain(restored);
    setVerification(res);
    showToast(t('audit.restoreBtn'));
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        note: 'Local SHA-256 tamper-evident log (not a blockchain).',
        exportedAt: new Date().toISOString(),
        entries: auditLog,
        disputes,
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'schemesaathi-audit-log.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('audit.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('audit.subtitle')}</p>
      </div>

      {/* Honest limitation banner */}
      <div className="hc-surface rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div className="text-xs leading-relaxed text-amber-950">
          <strong className="block text-sm mb-0.5">{t('audit.honestNoteTitle')}</strong>
          <span>{t('audit.honestNoteBody')}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleVerify()}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{t('audit.verifyBtn')}</span>
        </button>

        <button
          type="button"
          disabled={auditLog.length === 0}
          onClick={() => void handleTamperDemo()}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
        >
          <AlertTriangle className="h-4 w-4" />
          <span>{t('audit.tamperBtn')}</span>
        </button>

        {auditBackup && (
          <button
            type="button"
            onClick={() => void handleRestore()}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t('audit.restoreBtn')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleExportJson}
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-surface-muted"
        >
          <Download className="h-4 w-4" />
          <span>{t('audit.exportBtn')}</span>
        </button>
      </div>

      {/* Verification banner */}
      {verification && (
        <div
          role="status"
          className={`hc-surface flex items-start gap-2.5 rounded-2xl border p-4 text-sm font-bold ${
            verification.valid
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-rose-300 bg-rose-50 text-rose-900'
          }`}
        >
          {verification.valid ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <span>
            {verification.valid
              ? t('audit.chainValid', { count: verification.checkedEntries })
              : t('audit.chainBroken', {
                  index: verification.brokenIndex ?? 0,
                  reason: verification.reason ?? 'Hash mismatch',
                })}
          </span>
        </div>
      )}

      {/* Audit Entries */}
      <section className="space-y-3">
        {auditLog.length === 0 ? (
          <div className="hc-surface rounded-2xl border border-surface-border bg-white p-6 text-center text-sm text-slate-600">
            {t('audit.empty')}
          </div>
        ) : (
          auditLog.map((entry) => {
            const isBroken = verification && !verification.valid && verification.brokenIndex === entry.index;
            return (
              <article
                key={`${entry.index}-${entry.time}`}
                className={`hc-surface rounded-2xl border p-4 space-y-2 ${
                  isBroken
                    ? 'border-rose-400 bg-rose-50'
                    : 'border-surface-border bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-800">
                      {t('audit.entryIndex', { index: entry.index })}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {t(`audit.actions.${entry.action}`)}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {new Date(entry.time).toLocaleString()}
                  </span>
                </div>

                <p className="text-sm text-slate-700">
                  {formatAuditDisplayText(entry.summary, t)}
                </p>
                <div className="grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2">
                  <div>
                    <strong>{t('audit.inputs')}:</strong>{' '}
                    {formatAuditDisplayText(entry.inputsSummary, t)}
                  </div>
                  <div>
                    <strong>{t('audit.result')}:</strong>{' '}
                    {formatAuditDisplayText(entry.resultSummary, t)}
                  </div>
                </div>
                <div className="rounded-lg bg-surface-base p-2 font-mono text-[10px] text-slate-600 break-all space-y-0.5">
                  <div>
                    <strong>{t('audit.prevHash')}:</strong> {entry.prevHash}
                  </div>
                  <div>
                    <strong>{t('audit.hash')}:</strong> {entry.hash}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Dispute history */}
      <section className="space-y-3 pt-2">
        <h2 className="text-xl font-bold text-slate-900">{t('audit.disputeHistoryTitle')}</h2>
        {disputes.length === 0 ? (
          <div className="hc-surface rounded-2xl border border-surface-border bg-white p-5 text-sm text-slate-600">
            {t('audit.noDisputes')}
          </div>
        ) : (
          <div className="space-y-2.5">
            {disputes.map((d) => (
              <div
                key={d.id}
                className="hc-surface rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-indigo-900">
                    {d.id} · {formatFieldLabel(d.field, t)}:{' '}
                    {formatFieldValue(d.field, d.oldValue, t)} →{' '}
                    {formatFieldValue(d.field, d.newValue, t)}
                  </span>
                  <span className="text-xs text-slate-600">{new Date(d.time).toLocaleString()}</span>
                </div>
                <p className="text-xs text-slate-700">{d.reason}</p>
                <p className="text-xs font-semibold text-indigo-800">
                  {formatOutcomeLabel(d.beforeOutcome, t)} ({formatINR(d.beforeLoan)}) →{' '}
                  {formatOutcomeLabel(d.afterOutcome, t)} ({formatINR(d.afterLoan)})
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
