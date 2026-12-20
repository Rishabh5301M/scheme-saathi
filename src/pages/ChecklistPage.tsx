import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Copy,
  FileDown,
  MapPin,
  Share2,
  Square,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import partnersData from '../data/partners.json';
import { buildAmortizationSchedule } from '../engine/emi';
import { formatINR } from '../engine/format';
import { recommendScheme } from '../engine/recommend';
import type { Partner } from '../engine/types';
import { useAppStore } from '../store/useAppStore';

const partners = partnersData as Partner[];

export function ChecklistPage() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const consent = useAppStore((s) => s.consent);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const selectedPartnerId = useAppStore((s) => s.selectedPartnerId);
  const checkedDocs = useAppStore((s) => s.checkedDocs);
  const toggleDoc = useAppStore((s) => s.toggleDoc);
  const showToast = useAppStore((s) => s.showToast);

  const [generatingPdf, setGeneratingPdf] = useState(false);

  const rec = useMemo(
    () => recommendScheme(profile, config, schemes, consent.scopes),
    [profile, config, schemes, consent.scopes],
  );

  const emiPreview = useMemo(() => {
    if (!rec.scheme || rec.loanAmount <= 0) return null;
    return buildAmortizationSchedule({
      principal: rec.loanAmount,
      annualRate: rec.scheme.annualRate,
      tenureMonths: rec.scheme.tenureMonths,
      moratoriumMonths: rec.scheme.moratoriumMonths,
      moratoriumMode: config.defaultMoratoriumMode,
    });
  }, [rec.scheme, rec.loanAmount, config.defaultMoratoriumMode]);

  const selectedPartner = partners.find((p) => p.id === selectedPartnerId) ?? null;

  const docIds = useMemo(() => {
    const base = ['identity', 'address', 'category', 'income', 'bank', 'photos'];
    if (profile.purpose === 'education') {
      return [...base, 'admission', 'marksheets'];
    }
    return [...base, 'project_report'];
  }, [profile.purpose]);

  const doneCount = docIds.filter((id) => checkedDocs[id]).length;
  const pct = Math.round((doneCount / docIds.length) * 100);

  const buildPlainSummary = (): string => {
    const schemeLine = rec.scheme
      ? `${rec.scheme.name} (${rec.scheme.annualRate}% p.a., ${rec.scheme.tenureMonths} mo)`
      : rec.outcome;
    const lines = [
      'SchemeSaathi Summary (Synthetic / On-device)',
      `Consent Receipt: ${consent.receiptId ?? 'Not saved'}`,
      `Purpose: ${profile.purpose}`,
      `Cost: ${formatINR(profile.projectCost ?? 0)}`,
      `Annual Income: ${formatINR(profile.annualFamilyIncome ?? 0)}`,
      `Matched Scheme: ${schemeLine}`,
      `Estimated Loan: ${formatINR(rec.loanAmount)}`,
      `Min Margin: ${formatINR(rec.marginRequired)}`,
      `Estimated EMI: ${emiPreview ? formatINR(emiPreview.monthlyEmi) : 'N/A'}`,
      `Chosen Partner: ${selectedPartner ? `${selectedPartner.name} (${selectedPartner.phone})` : 'None selected'}`,
      `Checklist Ready: ${doneCount}/${docIds.length}`,
      'Note: Confirm exact document list with the channel partner.',
    ];
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    const text = buildPlainSummary();
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('app.copied'));
    } catch {
      showToast(text.slice(0, 80));
    }
  };

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      let y = 48;

      doc.setFillColor(15, 92, 92);
      doc.rect(0, 0, 595, 76, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.text('SchemeSaathi — Application Summary', 40, 38);
      doc.setFontSize(10);
      doc.text('100% Client-Side • Synthetic Sample Demo (SIH26092)', 40, 56);

      y = 108;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(12);
      doc.text('1. Applicant Inputs & Consent Receipt', 40, y);
      y += 18;
      doc.setFontSize(10);
      doc.text(`Consent Receipt: ${consent.receiptId ?? 'Not recorded'}`, 48, y);
      y += 15;
      doc.text(`Purpose: ${profile.purpose}   |   Category: ${profile.category ?? 'undisclosed'}`, 48, y);
      y += 15;
      doc.text(`Estimated Cost: Rs. ${Math.round(profile.projectCost ?? 0).toLocaleString('en-IN')}`, 48, y);
      y += 15;
      doc.text(`Annual Family Income: Rs. ${Math.round(profile.annualFamilyIncome ?? 0).toLocaleString('en-IN')}`, 48, y);
      y += 15;
      doc.text(`Location: ${[profile.district, profile.state].filter(Boolean).join(', ') || 'Not set'}`, 48, y);

      y += 30;
      doc.setFontSize(12);
      doc.text('2. Recommended Scheme & EMI Estimate', 40, y);
      y += 18;
      doc.setFontSize(10);
      doc.text(`Outcome / Scheme: ${rec.scheme ? rec.scheme.name : rec.outcome}`, 48, y);
      y += 15;
      doc.text(`Estimated Loan: Rs. ${Math.round(rec.loanAmount).toLocaleString('en-IN')}`, 48, y);
      y += 15;
      doc.text(`Min Margin Money: Rs. ${Math.round(rec.marginRequired).toLocaleString('en-IN')}`, 48, y);
      y += 15;
      if (rec.scheme) {
        doc.text(
          `Rate: ${rec.scheme.annualRate}% p.a. (${rec.scheme.source}) | Tenure: ${rec.scheme.tenureMonths} mo (incl. ${rec.scheme.moratoriumMonths} mo moratorium)`,
          48,
          y,
        );
        y += 15;
      }
      if (emiPreview) {
        doc.text(
          `Monthly EMI: Rs. ${Math.round(emiPreview.monthlyEmi).toLocaleString('en-IN')} | Total Interest: Rs. ${Math.round(emiPreview.totalInterest).toLocaleString('en-IN')}`,
          48,
          y,
        );
        y += 15;
      }

      y += 22;
      doc.setFontSize(12);
      doc.text('3. Chosen Channel Partner (Synthetic Demo)', 40, y);
      y += 18;
      doc.setFontSize(10);
      if (selectedPartner) {
        doc.text(`${selectedPartner.name} (${selectedPartner.type})`, 48, y);
        y += 15;
        doc.text(`Address: ${selectedPartner.address}`, 48, y);
        y += 15;
        doc.text(`Phone: ${selectedPartner.phone} | NPA: ${selectedPartner.npaPct}%`, 48, y);
        y += 15;
      } else {
        doc.text('No partner selected yet. Visit /partners to pick an eligible channel partner.', 48, y);
        y += 15;
      }

      y += 22;
      doc.setFontSize(12);
      doc.text(`4. Typical Document Checklist (${doneCount}/${docIds.length} ready)`, 40, y);
      y += 18;
      doc.setFontSize(9.5);
      for (const id of docIds) {
        const mark = checkedDocs[id] ? '[X]' : '[ ]';
        const label = t(`checklist.items.${id}`, { lng: 'en' });
        doc.text(`${mark} ${label}`, 48, y);
        y += 15;
      }

      y += 16;
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(9);
      doc.text('Note: Typical checklist — confirm exact requirements with your channel partner.', 40, y);
      y += 14;
      doc.text('Generated locally in your browser. Zero data sent to any server.', 40, y);

      doc.save(`schemesaathi-summary-${rec.outcome}.pdf`);
      showToast('PDF downloaded ✓');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(buildPlainSummary())}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {t('checklist.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t('checklist.subtitle')}</p>
      </div>

      <div className="hc-surface rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
        {t('checklist.typicalNote')}
      </div>

      {/* Selected Partner Summary */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t('checklist.selectedPartner')}
          </div>
          {selectedPartner ? (
            <>
              <div className="text-sm font-bold text-slate-900">{selectedPartner.name}</div>
              <div className="text-xs text-slate-600">
                {selectedPartner.type} • {selectedPartner.phone}
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-600">{t('checklist.noPartnerSelected')}</div>
          )}
        </div>
        <Link
          to="/partners"
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-700"
        >
          <MapPin className="h-4 w-4" />
          <span>{t('checklist.choosePartner')}</span>
        </Link>
      </section>

      {/* Progress & Checklist */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm font-bold text-slate-900">
            <span>{t('checklist.progress', { done: doneCount, total: docIds.length })}</span>
            <span className="text-brand-700">{pct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <ul className="space-y-2">
          {docIds.map((id) => {
            const checked = Boolean(checkedDocs[id]);
            return (
              <li key={id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleDoc(id)}
                  className={`tap-target flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    checked
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-surface-border bg-white text-slate-800 hover:bg-surface-base'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="h-5 w-5 shrink-0 text-slate-400" />
                  )}
                  <span className={checked ? 'line-through opacity-80' : ''}>
                    {t(`checklist.items.${id}`)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Export & Share Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={generatingPdf}
          onClick={() => void handleDownloadPdf()}
          className="tap-target inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          <FileDown className="h-4 w-4" />
          <span>{generatingPdf ? t('checklist.generatingPdf') : t('checklist.downloadPdf')}</span>
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="tap-target inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
        >
          <Share2 className="h-4 w-4" />
          <span>{t('checklist.whatsappShare')}</span>
        </a>

        <button
          type="button"
          onClick={() => void handleCopySummary()}
          className="tap-target inline-flex items-center gap-2 rounded-xl border border-surface-border bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-surface-muted"
        >
          <Copy className="h-4 w-4" />
          <span>{t('checklist.copySummary')}</span>
        </button>
      </div>
    </div>
  );
}
