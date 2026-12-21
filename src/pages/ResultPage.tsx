import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  HelpCircle,
  MapPin,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { buildAmortizationSchedule, getQuarterlyInstalment } from '../engine/emi';
import { buildExplanationTrace } from '../engine/explain';
import { formatINR, parseNumericInput } from '../engine/format';
import { formatFieldLabel, formatOutcomeLabel } from '../utils/labels';
import { recommendScheme } from '../engine/recommend';
import type { Profile, RuleResult } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { EmptyStateCard } from '../components/common/EmptyStateCard';
import { HintPopover } from '../components/common/HintPopover';
import { InformalLoanCard } from '../components/common/InformalLoanCard';
import { ReadAloudButton } from '../components/common/ReadAloudButton';
import { SourceBadge } from '../components/common/SourceBadge';

interface DisputeDraft {
  field: keyof Profile;
  ruleId: string;
  oldValue: string;
  newValue: string;
  reason: string;
}

interface BeforeAfterSnapshot {
  field: string;
  beforeOutcome: string;
  afterOutcome: string;
  beforeLoan: number;
  afterLoan: number;
  reason: string;
}

export function ResultPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const resetApplicantProfile = useAppStore((s) => s.resetApplicantProfile);
  const consent = useAppStore((s) => s.consent);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const recordDispute = useAppStore((s) => s.recordDispute);
  const showToast = useAppStore((s) => s.showToast);

  const [dispute, setDispute] = useState<DisputeDraft | null>(null);
  const [snapshot, setSnapshot] = useState<BeforeAfterSnapshot | null>(null);

  const rec = useMemo(
    () => recommendScheme(profile, config, schemes, consent.scopes),
    [profile, config, schemes, consent.scopes],
  );

  const trace = useMemo(() => buildExplanationTrace(rec), [rec]);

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

  const quarterlyInstalment = emiPreview ? getQuarterlyInstalment(emiPreview) : 0;

  const readinessStyles = {
    green: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    amber: 'border-amber-300 bg-amber-50 text-amber-900',
    red: 'border-rose-300 bg-rose-50 text-rose-900',
  }[rec.readiness];

  const readinessLabel = {
    green: t('result.readinessGreen'),
    amber: t('result.readinessAmber'),
    red: t('result.readinessRed'),
  }[rec.readiness];

  const statusMeta = (status: RuleResult['status']) => {
    if (status === 'pass') {
      return {
        icon: CheckCircle2,
        cls: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        label: t('result.statusPass'),
      };
    }
    if (status === 'fail') {
      return {
        icon: XCircle,
        cls: 'text-rose-700 bg-rose-50 border-rose-200',
        label: t('result.statusFail'),
      };
    }
    return {
      icon: HelpCircle,
      cls: 'text-amber-700 bg-amber-50 border-amber-200',
      label: t('result.statusNeedsInfo'),
    };
  };

  const openDisputeForRule = (rule: RuleResult) => {
    const field: keyof Profile = rule.inputField ?? 'projectCost';
    const currentVal = profile[field];
    setDispute({
      field,
      ruleId: rule.ruleId,
      oldValue: currentVal !== undefined ? String(currentVal) : '',
      newValue: currentVal !== undefined ? String(currentVal) : '',
      reason: '',
    });
  };

  const handleSubmitDispute = async () => {
    if (!dispute) return;
    const beforeOutcome = rec.outcome;
    const beforeLoan = rec.loanAmount;

    const patch: Partial<Profile> = {};
    const isNumeric = ['projectCost', 'marginMoney', 'annualFamilyIncome', 'householdSize'].includes(
      dispute.field,
    );
    if (isNumeric) {
      const parsed = parseNumericInput(dispute.newValue);
      if (parsed !== undefined) {
        (patch as Record<string, number>)[dispute.field] = parsed;
      }
    } else if (dispute.field === 'category') {
      if (
        dispute.newValue === 'SC' ||
        dispute.newValue === 'other' ||
        dispute.newValue === 'undisclosed'
      ) {
        patch.category = dispute.newValue;
      }
    } else {
      (patch as Record<string, string>)[dispute.field] = dispute.newValue;
    }

    const updatedProfile: Profile = { ...profile, ...patch };
    updateProfile(patch);
    const afterRec = recommendScheme(updatedProfile, config, schemes, consent.scopes);

    await recordDispute({
      field: dispute.field,
      ruleId: dispute.ruleId,
      oldValue: dispute.oldValue || 'blank',
      newValue: dispute.newValue || 'blank',
      reason: dispute.reason.trim() || 'User flagged value for recomputation',
      beforeOutcome,
      afterOutcome: afterRec.outcome,
      beforeLoan,
      afterLoan: afterRec.loanAmount,
    });

    setSnapshot({
      field: dispute.field,
      beforeOutcome,
      afterOutcome: afterRec.outcome,
      beforeLoan,
      afterLoan: afterRec.loanAmount,
      reason: dispute.reason.trim() || 'Flagged for review',
    });
    setDispute(null);
    showToast(t('result.beforeAfterTitle'));
  };

  const applyCounterfactual = (field?: keyof Profile, value?: number | string) => {
    if (!field || value === undefined) return;
    updateProfile({ [field]: value } as Partial<Profile>);
    showToast(t('result.after'));
  };

  const readAloudText =
    rec.scheme && rec.outcome !== 'ineligible'
      ? `${t(rec.scheme.nameKey)}. ${t('result.loanAmount')} ${formatINR(rec.loanAmount)}. ${t(
          'result.interestRate',
        )} ${rec.scheme.annualRate}%. ${
          emiPreview ? `${t('result.estimatedEmi')} ${formatINR(emiPreview.monthlyEmi)}.` : ''
        }`
      : `${t('result.title')}. ${
          rec.outcome === 'ineligible'
            ? t('result.ineligibleBody')
            : rec.outcome === 'not_covered'
              ? t('result.notCoveredBody')
              : t('result.incompleteBody')
        }`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t('result.title')}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${readinessStyles}`}
            >
              {readinessLabel} • {t('result.readinessScore', { score: rec.readinessScore })}
            </span>
            {rec.scheme && (
              <SourceBadge
                source={rec.scheme.source}
                sourceUrl={rec.scheme.sourceUrl}
                sourceLabel={rec.scheme.sourceLabel}
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetApplicantProfile();
              showToast(t('wizard.newApplicantToast'));
              navigate('/start');
            }}
            className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-card px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-brand-600 hover:bg-paper-raised hover:text-ink-primary"
          >
            <RotateCcw className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
            <span>{t('wizard.newApplicantBtn')}</span>
          </button>
          <ReadAloudButton text={readAloudText} />
        </div>
      </div>

      {/* Before vs After dispute banner */}
      {snapshot && (
        <section className="hc-surface rounded-2xl border-2 border-indigo-300 bg-indigo-50 p-4 space-y-2">
          <h2 className="text-sm font-bold text-indigo-900">{t('result.beforeAfterTitle')}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-xl bg-white p-3 border border-indigo-100">
              <div className="text-xs font-bold text-slate-500">{t('result.before')}</div>
              <div className="font-bold text-slate-900">
                {formatOutcomeLabel(snapshot.beforeOutcome, t)} · {formatINR(snapshot.beforeLoan)}
              </div>
            </div>
            <div className="rounded-xl bg-white p-3 border border-indigo-200">
              <div className="text-xs font-bold text-indigo-700">{t('result.after')}</div>
              <div className="font-bold text-indigo-900">
                {formatOutcomeLabel(snapshot.afterOutcome, t)} · {formatINR(snapshot.afterLoan)}
              </div>
            </div>
          </div>
          <p className="text-xs text-indigo-800">{snapshot.reason}</p>
        </section>
      )}

      {/* Main Scheme Result Card */}
      <section className="hc-surface bento-aurora rounded-[24px] border p-6">
        {rec.outcome === 'incomplete' && (
          <EmptyStateCard
            title={t('result.outcomeIncomplete')}
            body={t('result.noProfileYet')}
          />
        )}

        {rec.outcome === 'not_covered' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-rose-700">
              <XCircle className="h-7 w-7" />
              <h2 className="text-2xl font-extrabold">{t('result.outcomeNotCovered')}</h2>
            </div>
            <p className="text-sm text-slate-700">{t('result.notCoveredBody')}</p>
          </div>
        )}

        {rec.outcome === 'ineligible' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-rose-700">
              <XCircle className="h-7 w-7" />
              <h2 className="text-2xl font-extrabold">{t('result.outcomeIneligible')}</h2>
            </div>
            <p className="text-sm text-slate-700">{t('result.ineligibleBody')}</p>
          </div>
        )}

        {rec.scheme && rec.outcome !== 'ineligible' && rec.outcome !== 'not_covered' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                  {t('result.recommendedLabel')}
                </p>
                <h2 className="mt-0.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {t(rec.scheme.nameKey)}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{t(rec.scheme.descriptionKey)}</p>
              </div>
              <SourceBadge
                source={rec.scheme.source}
                sourceUrl={rec.scheme.sourceUrl}
                sourceLabel={rec.scheme.sourceLabel}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <div className="bento-mint rounded-[20px] border p-4">
                <div className="text-xs font-medium text-brand-800">{t('result.loanAmount')}</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-brand-900 tabular-nums">
                  {formatINR(rec.loanAmount)}
                </div>
              </div>
              <div className="bento-indigo rounded-[20px] border p-4">
                <div className="flex items-center gap-1 text-xs font-medium text-[#43389A]">
                  <span>{t('result.marginNeeded')}</span>
                  <HintPopover termKey="marginMoney" />
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[#2E2473] tabular-nums">
                  {formatINR(rec.marginRequired)}
                </div>
              </div>
              <div className="bento-white rounded-[20px] border p-4">
                <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
                  <span>{t('result.estimatedEmi')}</span>
                  <HintPopover termKey="reducingBalance" />
                </div>
                <div className="mt-1 font-mono text-2xl font-semibold text-brand-800 tabular-nums">
                  {emiPreview ? formatINR(emiPreview.monthlyEmi) : '—'}
                </div>
                {emiPreview && (
                  <div className="mt-0.5 font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                    {t('result.quarterlyLine', { amount: formatINR(quarterlyInstalment) })}
                  </div>
                )}
              </div>
              <div className="bento-white rounded-[20px] border p-4">
                <div className="text-xs font-medium text-slate-600">{t('result.interestRate')}</div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {rec.scheme.annualRate}% {t('units.perAnnum')}
                </div>
              </div>
              <div className="bento-white rounded-[20px] border p-4">
                <div className="text-xs font-medium text-slate-600">{t('result.tenure')}</div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {t('result.months', { n: rec.scheme.tenureMonths })}
                </div>
              </div>
              <div className="bento-white rounded-[20px] border p-4">
                <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
                  <span>{t('result.moratorium')}</span>
                  <HintPopover termKey="moratorium" />
                </div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {t('result.months', { n: rec.scheme.moratoriumMonths })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/calculator"
                className="tap-target inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
              >
                <Calculator className="h-4 w-4" />
                <span>{t('result.nextCalculator')}</span>
              </Link>
              <Link
                to="/partners"
                className="tap-target inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-5 py-2.5 text-sm font-bold text-brand-800 hover:bg-brand-100"
              >
                <MapPin className="h-4 w-4" />
                <span>{t('result.nextPartners')}</span>
              </Link>
              <Link
                to="/checklist"
                className="tap-target inline-flex items-center gap-2 rounded-xl border border-surface-border bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-surface-muted"
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>{t('result.nextChecklist')}</span>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Informal Loan vs This Scheme Comparison */}
      {rec.scheme && emiPreview && rec.outcome !== 'ineligible' && rec.outcome !== 'not_covered' && (
        <InformalLoanCard
          principal={rec.loanAmount}
          tenureMonths={rec.scheme.tenureMonths}
          schemeName={t(rec.scheme.nameKey)}
          schemeRate={rec.scheme.annualRate}
          schemeMonthlyEmi={emiPreview.monthlyEmi}
          schemeTotalInterest={emiPreview.totalInterest}
          moratoriumMonths={rec.scheme.moratoriumMonths}
          moratoriumMode={config.defaultMoratoriumMode}
        />
      )}

      {/* Rule-by-rule check with "This looks wrong" dispute button */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">{t('result.ruleBreakdownTitle')}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {rec.rules.map((rule) => {
            const meta = statusMeta(rule.status);
            const Icon = meta.icon;
            return (
              <div
                key={rule.ruleId}
                className="hc-surface bento-white flex flex-col justify-between rounded-[20px] border p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{t(rule.labelKey)}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${meta.cls}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">
                    {t(rule.messageKey, rule.messageParams)}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-surface-border pt-2.5">
                  <SourceBadge
                    source={rule.source}
                    sourceUrl={rule.sourceUrl}
                    sourceLabel={rule.sourceLabel}
                  />
                  <button
                    type="button"
                    onClick={() => openDisputeForRule(rule)}
                    className="tap-target inline-flex items-center gap-1 rounded-lg border border-surface-border px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-saffron-50 hover:border-saffron-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{t('result.disputeBtn')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Numbered "Why This Scheme" Trace + Counterfactuals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hc-surface bento-white rounded-[22px] border p-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t('result.whyTitle')}</h2>
          <ol className="space-y-2.5">
            {trace.map((step) => (
              <li key={`${step.step}-${step.ruleId}`} className="flex items-start gap-3">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {step.step}
                </span>
                <div className="text-sm">
                  <div className="font-bold text-slate-900">{t(step.titleKey)}</div>
                  <p className="text-slate-600">{t(step.detailKey, step.detailParams)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="hc-surface bento-white rounded-[22px] border p-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t('result.counterfactualTitle')}</h2>
          {rec.counterfactuals.length === 0 ? (
            <p className="text-sm font-medium text-emerald-700">{t('result.noCounterfactuals')}</p>
          ) : (
            <ul className="space-y-2.5">
              {rec.counterfactuals.map((cf) => (
                <li
                  key={cf.id}
                  className="rounded-xl border border-saffron-200 bg-saffron-50 p-3 text-sm text-slate-800"
                >
                  <p>{t(cf.messageKey, cf.messageParams)}</p>
                  {cf.actionField && cf.suggestedValue !== undefined && (
                    <button
                      type="button"
                      onClick={() => applyCounterfactual(cf.actionField, cf.suggestedValue)}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white border border-saffron-300 px-3 py-1 text-xs font-bold text-saffron-700 hover:bg-saffron-100"
                    >
                      <span>{t('result.applySuggestion')}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-surface-border pt-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              {t('result.assumptionsTitle')}
            </h3>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
              {rec.assumptionsUsed.map((key) => (
                <li key={key}>{t(key)}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Dispute Modal */}
      {dispute && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="hc-surface w-full max-w-md rounded-2xl border border-surface-border bg-white p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t('result.disputeTitle')}</h2>
            <p className="text-xs text-slate-600">{t('result.disputeSubtitle')}</p>

            <div>
              <label htmlFor="dispute-val" className="block text-sm font-bold text-slate-900">
                {t('result.disputeNewValue')} ({formatFieldLabel(dispute.field, t)})
              </label>
              {dispute.field === 'category' ? (
                <select
                  id="dispute-val"
                  value={dispute.newValue}
                  onChange={(e) => setDispute({ ...dispute, newValue: e.target.value })}
                  className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
                >
                  <option value="SC">{t('wizard.categorySc')}</option>
                  <option value="other">{t('wizard.categoryOther')}</option>
                  <option value="undisclosed">{t('wizard.categoryUndisclosed')}</option>
                </select>
              ) : (
                <input
                  id="dispute-val"
                  type="text"
                  value={dispute.newValue}
                  onChange={(e) => setDispute({ ...dispute, newValue: e.target.value })}
                  className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm font-semibold"
                />
              )}
            </div>

            <div>
              <label htmlFor="dispute-reason" className="block text-sm font-bold text-slate-900">
                {t('result.disputeReason')}
              </label>
              <textarea
                id="dispute-reason"
                rows={3}
                value={dispute.reason}
                onChange={(e) => setDispute({ ...dispute, reason: e.target.value })}
                placeholder={t('result.disputeReasonPlaceholder')}
                className="mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDispute(null)}
                className="tap-target rounded-xl border border-surface-border px-4 py-2 text-sm font-semibold text-slate-700"
              >
                {t('app.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitDispute()}
                className="tap-target rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700"
              >
                {t('result.disputeSubmit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
