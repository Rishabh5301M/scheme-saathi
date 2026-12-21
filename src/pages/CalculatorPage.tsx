import { useMemo, useState, type CSSProperties } from 'react';
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OFFICIAL_SOURCES } from '../config';
import partnersData from '../data/partners.json';
import {
  buildAmortizationSchedule,
  checkAffordability,
  clampMarginMoney,
  getQuarterlyInstalment,
  reverseFromSavings,
  reverseFromTargetEmi,
  scheduleToCsv,
  simulatePrepayment,
} from '../engine/emi';
import { formatCompactINR, formatINR, parseNumericInput } from '../engine/format';
import { calculateLoanBreakdown, recommendScheme } from '../engine/recommend';
import type { MoratoriumMode, Partner } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { AffordabilityArcGauge } from '../components/common/AffordabilityArcGauge';
import { HintPopover } from '../components/common/HintPopover';
import { InformalLoanCard } from '../components/common/InformalLoanCard';
import { SourceBadge } from '../components/common/SourceBadge';

const allPartners = partnersData as Partner[];

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function BentoChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="hc-surface rounded-xl border border-paper-border bg-paper-card px-3.5 py-2.5 shadow-[0_8px_24px_rgba(31,27,22,0.10)]">
      <div className="mb-1.5 font-mono text-xs font-medium text-ink-muted">{label}</div>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#0F5C5C' }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold text-ink-primary tabular-nums">
              {formatINR(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function rangeStyle(value: number, min: number, max: number): CSSProperties {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return { '--range-progress': `${Math.max(0, Math.min(100, pct))}%` } as CSSProperties;
}

export function CalculatorPage() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const selectedPartnerId = useAppStore((s) => s.selectedPartnerId);

  const selectedPartner = allPartners.find((p) => p.id === selectedPartnerId) ?? null;

  const initialCost = profile.projectCost ?? 140000;
  const [cost, setCost] = useState<number>(initialCost);
  const [margin, setMargin] = useState<number>(() =>
    clampMarginMoney(initialCost, profile.marginMoney ?? 15000, config.minMarginShare),
  );
  const [moratoriumMode, setMoratoriumMode] = useState<MoratoriumMode>(config.defaultMoratoriumMode);
  const [purposeMode, setPurposeMode] = useState<'business' | 'education'>(profile.purpose);
  const [eduRate, setEduRate] = useState<number>(config.defaultEducationRatePct);
  const [eduMoratorium, setEduMoratorium] = useState<number>(
    config.defaultEducationMoratoriumMonths,
  );
  const [tenureOverride, setTenureOverride] = useState<number | null>(null);
  const [tableView, setTableView] = useState<'monthly' | 'quarterly'>('monthly');

  // Prepayment What-If state
  const [prepayExtra, setPrepayExtra] = useState<number>(10000);
  const [prepayMonth, setPrepayMonth] = useState<number>(6);

  // Reverse calculator state
  const [revSavings, setRevSavings] = useState<number>(25000);
  const [revTargetEmi, setRevTargetEmi] = useState<number>(5000);

  const safeMargin = clampMarginMoney(cost, margin, config.minMarginShare);

  const activeRec = useMemo(
    () =>
      recommendScheme(
        {
          ...profile,
          purpose: purposeMode,
          projectCost: cost,
          marginMoney: safeMargin,
        },
        config,
        schemes,
      ),
    [profile, purposeMode, cost, safeMargin, config, schemes],
  );

  const activeScheme = activeRec.scheme;
  const isNbfcMicro = selectedPartner?.type === 'NBFC-MFI' && activeScheme?.id === 'micro';
  const effectiveRate =
    purposeMode === 'education'
      ? eduRate
      : isNbfcMicro
        ? OFFICIAL_SOURCES.nbfcMfiMicroRatePct
        : activeScheme?.annualRate ?? 6.5;
  const effectiveMoratorium =
    purposeMode === 'education' ? eduMoratorium : activeScheme?.moratoriumMonths ?? 3;
  const effectiveTenure = tenureOverride ?? activeScheme?.tenureMonths ?? 36;

  const breakdown = useMemo(() => {
    if (!activeScheme) return { loanAmount: 0, marginRequired: cost };
    return calculateLoanBreakdown(cost, activeScheme, config, safeMargin);
  }, [cost, activeScheme, config, safeMargin]);

  const schedule = useMemo(
    () =>
      buildAmortizationSchedule({
        principal: breakdown.loanAmount,
        annualRate: effectiveRate,
        tenureMonths: effectiveTenure,
        moratoriumMonths: effectiveMoratorium,
        moratoriumMode,
      }),
    [breakdown.loanAmount, effectiveRate, effectiveTenure, effectiveMoratorium, moratoriumMode],
  );

  const affordability = useMemo(
    () =>
      checkAffordability(
        schedule.monthlyEmi,
        profile.annualFamilyIncome ?? 0,
        config.affordabilityEmiRatio,
      ),
    [schedule.monthlyEmi, profile.annualFamilyIncome, config.affordabilityEmiRatio],
  );

  const quarterlyInstalment = useMemo(() => getQuarterlyInstalment(schedule), [schedule]);

  const prepayResult = useMemo(
    () => simulatePrepayment(schedule, prepayExtra, prepayMonth),
    [schedule, prepayExtra, prepayMonth],
  );

  const revSavingsRes = useMemo(
    () => reverseFromSavings(revSavings, config, schemes),
    [revSavings, config, schemes],
  );

  const revEmiRes = useMemo(
    () =>
      reverseFromTargetEmi(
        revTargetEmi,
        effectiveRate,
        Math.max(12, effectiveTenure - effectiveMoratorium),
        config,
      ),
    [revTargetEmi, effectiveRate, effectiveTenure, effectiveMoratorium, config],
  );

  const handleCostChange = (nextCost: number) => {
    const prevScheme = activeScheme?.id;
    const clampedMargin = clampMarginMoney(nextCost, margin, config.minMarginShare);
    setCost(nextCost);
    setMargin(clampedMargin);
    updateProfile({ projectCost: nextCost, marginMoney: clampedMargin });
    const nextRec = recommendScheme(
      { ...profile, purpose: purposeMode, projectCost: nextCost, marginMoney: clampedMargin },
      config,
      schemes,
    );
    if (nextRec.scheme?.id !== prevScheme) {
      setTenureOverride(null);
    }
  };

  const handleExportCsv = () => {
    const csv = scheduleToCsv(schedule);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `schemesaathi-amortization-${activeScheme?.id ?? 'plan'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const chartData = useMemo(() => {
    if (tableView === 'quarterly') {
      return schedule.quarterlySchedule.map((q) => ({
        name: `Q${q.quarter}`,
        principal: Math.round(q.totalPrincipal),
        interest: Math.round(q.totalInterest),
        balance: Math.round(q.closingBalance),
      }));
    }
    return schedule.schedule.map((row) => ({
      name: `M${row.month}`,
      principal: Math.round(row.principal),
      interest: Math.round(row.interest),
      balance: Math.round(row.closingBalance),
    }));
  }, [schedule, tableView]);

  const maxCost = purposeMode === 'education' ? config.defaultEducationCostCeiling : 5200000;
  const minMargin = Math.round(cost * config.minMarginShare);
  const maxMargin = Math.max(Math.round(cost * 0.5), minMargin);

  const capHit =
    activeScheme !== null &&
    cost * Math.min(activeScheme.loanShare, config.maxLoanShare) > activeScheme.loanCap;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
          {t('calculator.title')}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">{t('calculator.subtitle')}</p>
      </div>

      {/* Mode switch + active scheme badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="hc-surface inline-flex rounded-lg border border-paper-border bg-paper-raised p-1">
          <button
            type="button"
            onClick={() => {
              setPurposeMode('business');
              setTenureOverride(null);
            }}
            className={`min-h-[40px] rounded-[6px] px-4 text-sm font-medium transition-colors duration-150 ease-passbook ${
              purposeMode === 'business'
                ? 'bg-brand-600 text-white'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {t('wizard.purposeBusiness')}
          </button>
          <button
            type="button"
            onClick={() => {
              setPurposeMode('education');
              setTenureOverride(null);
            }}
            className={`min-h-[40px] rounded-[6px] px-4 text-sm font-medium transition-colors duration-150 ease-passbook ${
              purposeMode === 'education'
                ? 'bg-brand-600 text-white'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {t('schemes.education.name')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-800">
            {t('calculator.activeScheme')}:{' '}
            <strong className="font-semibold">
              {activeScheme ? t(activeScheme.nameKey) : t('result.outcomeNotCovered')}
            </strong>
          </span>
          {activeScheme && (
            <SourceBadge
              source={activeScheme.source}
              sourceUrl={activeScheme.sourceUrl}
              sourceLabel={activeScheme.sourceLabel}
            />
          )}
          {capHit && activeScheme && (
            <span className="rounded-[6px] border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-medium text-amber-800 tabular-nums">
              {t('calculator.capApplied', { cap: formatINR(activeScheme.loanCap) })}
            </span>
          )}
        </div>
      </div>

      {/* NBFC-MFI Rate Transparency Callout */}
      {isNbfcMicro && (
        <div className="hc-surface flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.75} aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">{t('partners.nbfcRateTitle')}</p>
            <p>
              {t('partners.nbfcRateBody')}{' '}
              <a
                href={OFFICIAL_SOURCES.dosjeFaq}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold underline decoration-amber-400 underline-offset-2 hover:text-amber-800"
              >
                <span>DoSJE FAQ</span>
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>
      )}

      {/* Bento Sliders + KPI Grid + Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <section className="hc-surface bento-white space-y-6 rounded-[22px] border p-6 lg:col-span-5">
          {/* Cost slider */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-cost" className="text-sm font-medium text-ink-primary">
                {t('calculator.projectCost')}
              </label>
              <span className="font-mono text-base font-semibold text-brand-700 tabular-nums">
                {formatINR(cost)}
              </span>
            </div>
            <input
              id="calc-cost"
              type="range"
              min={20000}
              max={maxCost}
              step={10000}
              value={cost}
              style={rangeStyle(cost, 20000, maxCost)}
              onChange={(e) => handleCostChange(Number(e.target.value))}
              className="slider-passbook w-full"
            />
            <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
              <span>₹20,000</span>
              <button
                type="button"
                onClick={() => handleCostChange(config.microCostCeiling)}
                className="font-medium text-brand-700 underline decoration-brand-200 underline-offset-2"
              >
                {formatINR(config.microCostCeiling)}
              </button>
              <button
                type="button"
                onClick={() => handleCostChange(config.microCostCeiling + 1)}
                className="font-medium text-amber-800 underline decoration-amber-200 underline-offset-2"
              >
                {formatINR(config.microCostCeiling + 1)}
              </button>
              <span>{formatCompactINR(maxCost)}</span>
            </div>
            <p className="text-xs text-ink-muted">{t('calculator.crossingHint')}</p>
          </div>

          <div className="passbook-rule" />

          {/* Margin slider */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-margin" className="inline-flex items-center gap-1 text-sm font-medium text-ink-primary">
                <span>{t('calculator.marginMoney')}</span>
                <HintPopover termKey="marginMoney" />
              </label>
              <span className="font-mono text-base font-semibold text-ink-primary tabular-nums">
                {formatINR(safeMargin)}
              </span>
            </div>
            <input
              id="calc-margin"
              type="range"
              min={minMargin}
              max={maxMargin}
              step={1000}
              value={safeMargin}
              style={rangeStyle(safeMargin, minMargin, maxMargin)}
              onChange={(e) => {
                const v = clampMarginMoney(cost, Number(e.target.value), config.minMarginShare);
                setMargin(v);
                updateProfile({ marginMoney: v });
              }}
              className="slider-passbook w-full"
            />
            <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
              <span>{formatINR(minMargin)}</span>
              <span>{formatINR(maxMargin)}</span>
            </div>
          </div>

          <div className="passbook-rule" />

          {/* Tenure slider */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-tenure" className="text-sm font-medium text-ink-primary">
                {t('calculator.tenureMonths')}
              </label>
              <span className="font-mono text-base font-semibold text-ink-primary tabular-nums">
                {effectiveTenure} {t('units.monthsShort')}
              </span>
            </div>
            <input
              id="calc-tenure"
              type="range"
              min={12}
              max={purposeMode === 'education' ? 144 : 120}
              step={3}
              value={effectiveTenure}
              style={rangeStyle(effectiveTenure, 12, purposeMode === 'education' ? 144 : 120)}
              onChange={(e) => setTenureOverride(Number(e.target.value))}
              className="slider-passbook w-full"
            />
            <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
              <span>12 {t('units.monthsShort')}</span>
              <span>{purposeMode === 'education' ? 144 : 120} {t('units.monthsShort')}</span>
            </div>
          </div>

          {/* Education-specific assumed sliders */}
          {purposeMode === 'education' && (
            <div className="space-y-4 rounded-xl border border-paper-border border-l-2 border-l-amber-600 bg-amber-50/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-900">
                  {t('schemes.education.name')}
                </span>
                <SourceBadge source="assumption" />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-ink-primary">
                  <label htmlFor="edu-rate-slider">{t('calculator.eduRate')}</label>
                  <span className="font-mono tabular-nums">{eduRate.toFixed(1)}%</span>
                </div>
                <input
                  id="edu-rate-slider"
                  type="range"
                  min={6.5}
                  max={15.0}
                  step={0.5}
                  value={eduRate}
                  style={rangeStyle(eduRate, 6.5, 15.0)}
                  onChange={(e) => setEduRate(Number(e.target.value))}
                  className="slider-passbook slider-amber w-full"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-ink-primary">
                  <label htmlFor="edu-mor-slider">{t('calculator.eduMoratorium')}</label>
                  <span className="font-mono tabular-nums">
                    {eduMoratorium} {t('units.monthsShort')}
                  </span>
                </div>
                <input
                  id="edu-mor-slider"
                  type="range"
                  min={3}
                  max={60}
                  step={3}
                  value={eduMoratorium}
                  style={rangeStyle(eduMoratorium, 3, 60)}
                  onChange={(e) => setEduMoratorium(Number(e.target.value))}
                  className="slider-passbook slider-amber w-full"
                />
              </div>
            </div>
          )}

          <div className="passbook-rule" />

          {/* Moratorium mode toggle */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-sm font-medium text-ink-primary">
                <span>{t('calculator.moratoriumMode')}</span>
                <HintPopover termKey="moratorium" />
              </span>
              <SourceBadge source="assumption" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={moratoriumMode === 'interest-only'}
                onClick={() => setMoratoriumMode('interest-only')}
                className={`tap-target rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ease-passbook ${
                  moratoriumMode === 'interest-only'
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-paper-border bg-paper-card text-ink-secondary hover:bg-paper-base'
                }`}
              >
                {t('calculator.interestOnly')}
              </button>
              <button
                type="button"
                aria-pressed={moratoriumMode === 'accruing'}
                onClick={() => setMoratoriumMode('accruing')}
                className={`tap-target rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ease-passbook ${
                  moratoriumMode === 'accruing'
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-paper-border bg-paper-card text-ink-secondary hover:bg-paper-base'
                }`}
              >
                {t('calculator.accruing')}
              </button>
            </div>
          </div>
        </section>

        {/* Live KPI Bento Cards + Affordability Arc Gauge + Charts */}
        <section className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {/* Signature Aurora (Indigo → Mint) bento Monthly EMI card */}
            <div className="hc-surface bento-aurora col-span-2 rounded-[20px] border p-5 sm:col-span-1">
              <div className="flex items-center gap-1 text-xs font-medium text-ink-secondary">
                <span>{t('calculator.monthlyEmi')}</span>
                <HintPopover termKey="reducingBalance" />
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-ink-primary tabular-nums sm:text-3xl">
                {formatINR(schedule.monthlyEmi)}
              </div>
              <div className="mt-0.5 font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                {t('result.quarterlyLine', { amount: formatINR(quarterlyInstalment) })}
              </div>
            </div>
            <div className="hc-surface bento-mint rounded-[20px] border p-5">
              <div className="text-xs font-medium text-brand-800">{t('result.loanAmount')}</div>
              <div className="mt-1.5 font-mono text-xl font-semibold text-brand-900 tabular-nums">
                {formatINR(breakdown.loanAmount)}
              </div>
            </div>
            <div className="hc-surface bento-indigo rounded-[20px] border p-5">
              <div className="text-xs font-medium text-[#43389A]">
                {t('calculator.totalInterest')}
              </div>
              <div className="mt-1.5 font-mono text-xl font-semibold text-[#2E2473] tabular-nums">
                {formatINR(schedule.totalInterest)}
              </div>
            </div>
            <div className="hc-surface bento-white rounded-[20px] border p-4">
              <div className="text-xs font-medium text-ink-muted">
                {t('calculator.totalPayable')}
              </div>
              <div className="mt-1 font-mono text-lg font-medium text-ink-primary tabular-nums">
                {formatINR(schedule.totalPayable)}
              </div>
            </div>
            <div className="hc-surface bento-white rounded-[20px] border p-4">
              <div className="text-xs font-medium text-ink-muted">
                {t('calculator.repaymentMonths')}
              </div>
              <div className="mt-1 font-mono text-lg font-medium text-ink-primary tabular-nums">
                {effectiveMoratorium} {t('units.monthsShort')} + {schedule.repaymentMonths}{' '}
                {t('units.monthsShort')}
              </div>
            </div>
            <div className="hc-surface bento-white rounded-[20px] border p-4">
              <div className="text-xs font-medium text-ink-muted">
                {t('calculator.effectivePrincipal')}
              </div>
              <div className="mt-1 font-mono text-lg font-medium text-ink-primary tabular-nums">
                {formatINR(schedule.effectivePrincipalAfterMoratorium)}
              </div>
            </div>
          </div>

          {/* Affordability Check with Segmented Semi-Circle Arc Gauge */}
          <div className="hc-surface bento-white rounded-[22px] border p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink-primary">
                {t('calculator.affordabilityTitle')}
              </span>
              <SourceBadge source="assumption" />
            </div>

            {affordability.monthlyIncome > 0 ? (
              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <AffordabilityArcGauge
                    ratioPct={affordability.emiRatioPct}
                    limitPct={affordability.limitPct}
                  />
                </div>
                <div className="space-y-2 sm:col-span-7">
                  <div
                    className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                      affordability.withinLimit
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-rose-200 bg-rose-50 text-rose-900'
                    }`}
                  >
                    {affordability.withinLimit ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    )}
                    <span className="leading-relaxed">
                      {t(
                        affordability.withinLimit
                          ? 'calculator.affordabilityOk'
                          : 'calculator.affordabilityWarn',
                        {
                          pct: affordability.emiRatioPct.toFixed(1),
                          income: formatINR(affordability.monthlyIncome),
                          limit: affordability.limitPct.toFixed(0),
                        },
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-secondary">{t('calculator.affordabilityNoIncome')}</p>
            )}
          </div>

          {/* Modern Minimal Recharts Visualizations */}
          <div className="hc-surface bento-white space-y-5 rounded-[22px] border p-5">
            <h2 className="text-base font-semibold text-ink-primary">
              {t('calculator.chartTitle')}
            </h2>
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.slice(0, 24)} barCategoryGap="32%">
                    <CartesianGrid
                      vertical={false}
                      stroke="rgba(31, 27, 22, 0.12)"
                      strokeDasharray=""
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#6F665B', fontFamily: 'IBM Plex Mono' }}
                    />
                    <YAxis
                      width={68}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#6F665B', fontFamily: 'IBM Plex Mono' }}
                      tickFormatter={(v: number) => formatINR(v)}
                    />
                    <Tooltip
                      content={<BentoChartTooltip />}
                      cursor={{ fill: 'rgba(15, 92, 92, 0.05)' }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                    <Bar
                      dataKey="principal"
                      name={t('calculator.principalLabel')}
                      stackId="a"
                      fill="#0F5C5C"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="interest"
                      name={t('calculator.interestLabel')}
                      stackId="a"
                      fill="#8B7CE8"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="balanceAreaFill" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#8B7CE8" stopOpacity={0.22} />
                        <stop offset="55%" stopColor="#0F5C5C" stopOpacity={0.14} />
                        <stop offset="100%" stopColor="#5EC9A0" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="rgba(31, 27, 22, 0.12)"
                      strokeDasharray=""
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#6F665B', fontFamily: 'IBM Plex Mono' }}
                    />
                    <YAxis
                      width={82}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#6F665B', fontFamily: 'IBM Plex Mono' }}
                      tickFormatter={(v: number) => formatINR(v)}
                    />
                    <Tooltip content={<BentoChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="balance"
                      name={t('calculator.balanceLabel')}
                      stroke="#0F5C5C"
                      fill="url(#balanceAreaFill)"
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 4, fill: '#0F5C5C', stroke: '#FDFBF7', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Informal Loan vs This Scheme Comparison */}
      {activeScheme && breakdown.loanAmount > 0 && (
        <InformalLoanCard
          principal={breakdown.loanAmount}
          tenureMonths={effectiveTenure}
          schemeName={t(activeScheme.nameKey)}
          schemeRate={effectiveRate}
          schemeMonthlyEmi={schedule.monthlyEmi}
          schemeTotalInterest={schedule.totalInterest}
          moratoriumMonths={effectiveMoratorium}
          moratoriumMode={moratoriumMode}
        />
      )}

      {/* Prepayment What-If + Reverse Calculators */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hc-surface bento-white space-y-4 rounded-[22px] border p-6">
          <div>
            <h2 className="text-lg font-semibold text-ink-primary">{t('calculator.prepayTitle')}</h2>
            <p className="text-xs text-ink-secondary">{t('calculator.prepaySubtitle')}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="prepay-extra" className="block text-xs font-medium text-ink-secondary">
                {t('calculator.prepayExtra')}
              </label>
              <input
                id="prepay-extra"
                type="number"
                min={0}
                value={prepayExtra}
                onChange={(e) => setPrepayExtra(parseNumericInput(e.target.value) ?? 0)}
                className="tap-target mt-1 w-full rounded-lg border border-paper-border bg-paper-base px-3 py-2 font-mono text-sm font-medium text-ink-primary tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="prepay-month" className="block text-xs font-medium text-ink-secondary">
                {t('calculator.prepayMonth')}
              </label>
              <input
                id="prepay-month"
                type="number"
                min={1}
                max={schedule.tenureMonths}
                value={prepayMonth}
                onChange={(e) =>
                  setPrepayMonth(
                    Math.max(1, Math.min(schedule.tenureMonths, Number(e.target.value) || 1)),
                  )
                }
                className="tap-target mt-1 w-full rounded-lg border border-paper-border bg-paper-base px-3 py-2 font-mono text-sm font-medium text-ink-primary tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="bento-mint rounded-xl border p-3 text-center">
              <div className="text-xs text-brand-800">{t('calculator.prepayMonthsSaved')}</div>
              <div className="mt-0.5 font-mono text-lg font-semibold text-brand-900 tabular-nums">
                {prepayResult.monthsSaved} {t('units.monthsShort')}
              </div>
            </div>
            <div className="bento-indigo rounded-xl border p-3 text-center">
              <div className="text-xs text-[#43389A]">{t('calculator.prepayInterestSaved')}</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[#2E2473] tabular-nums sm:text-base">
                {formatINR(prepayResult.interestSaved)}
              </div>
            </div>
            <div className="bento-row rounded-xl border p-3 text-center">
              <div className="text-xs text-ink-muted">{t('calculator.prepayNewDuration')}</div>
              <div className="mt-0.5 font-mono text-lg font-semibold text-ink-primary tabular-nums">
                {prepayResult.newTotalMonths} {t('units.monthsShort')}
              </div>
            </div>
          </div>
        </section>

        <section className="hc-surface bento-white space-y-4 rounded-[22px] border p-6">
          <h2 className="text-lg font-semibold text-ink-primary">{t('calculator.reverseTitle')}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="bento-mint space-y-2 rounded-xl border p-4">
              <h3 className="text-xs font-semibold text-brand-800">
                {t('calculator.reverseSavingsTitle')}
              </h3>
              <label htmlFor="rev-savings" className="block text-xs text-ink-muted">
                {t('calculator.reverseSavingsInput')}
              </label>
              <input
                id="rev-savings"
                type="number"
                min={0}
                value={revSavings}
                onChange={(e) => setRevSavings(parseNumericInput(e.target.value) ?? 0)}
                className="tap-target w-full rounded-lg border border-paper-border bg-paper-card px-2.5 py-1.5 font-mono text-sm font-medium text-ink-primary tabular-nums"
              />
              <div className="space-y-1 pt-1 text-xs text-ink-secondary">
                <div>
                  {t('calculator.reverseMaxCost')}:{' '}
                  <strong className="font-mono text-ink-primary tabular-nums">
                    {formatINR(revSavingsRes.maxProjectCost)}
                  </strong>
                </div>
                <div>
                  {t('calculator.reverseMaxLoan')}:{' '}
                  <strong className="font-mono text-ink-primary tabular-nums">
                    {formatINR(revSavingsRes.loanAmount)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="bento-indigo space-y-2 rounded-xl border p-4">
              <h3 className="text-xs font-semibold text-[#43389A]">
                {t('calculator.reverseEmiTitle')}
              </h3>
              <label htmlFor="rev-emi" className="block text-xs text-ink-muted">
                {t('calculator.reverseEmiInput')}
              </label>
              <input
                id="rev-emi"
                type="number"
                min={0}
                value={revTargetEmi}
                onChange={(e) => setRevTargetEmi(parseNumericInput(e.target.value) ?? 0)}
                className="tap-target w-full rounded-lg border border-paper-border bg-paper-card px-2.5 py-1.5 font-mono text-sm font-medium text-ink-primary tabular-nums"
              />
              <div className="space-y-1 pt-1 text-xs text-ink-secondary">
                <div>
                  {t('calculator.reverseMaxLoan')}:{' '}
                  <strong className="font-mono text-ink-primary tabular-nums">
                    {formatINR(revEmiRes.maxLoan)}
                  </strong>
                </div>
                <div>
                  {t('calculator.reverseMinMargin')}:{' '}
                  <strong className="font-mono text-ink-primary tabular-nums">
                    {formatINR(revEmiRes.minMarginNeeded)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Side-by-side Scheme Comparison Table */}
      <section className="hc-surface bento-white space-y-3 overflow-x-auto rounded-[22px] border p-6">
        <h2 className="text-lg font-semibold text-ink-primary">{t('calculator.comparisonTitle')}</h2>
        <table className="w-full min-w-[540px] text-left text-sm">
          <thead>
            <tr className="border-b border-paper-border text-xs font-medium text-ink-muted">
              <th className="py-2.5 pr-3">{t('calculator.colMetric')}</th>
              {schemes.map((s) => (
                <th key={s.id} className="px-3 py-2.5 font-semibold text-ink-primary">
                  {t(s.nameKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-dashed divide-paper-rule">
            <tr>
              <td className="py-3 pr-3 font-medium text-ink-secondary">
                {t('calculator.cmpCostRange')}
              </td>
              {schemes.map((s) => (
                <td key={s.id} className="px-3 py-3 font-mono text-xs tabular-nums">
                  {formatCompactINR(s.minCost)} – {formatCompactINR(s.maxCost)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-3 font-medium text-ink-secondary">
                {t('calculator.cmpLoanShare')}
              </td>
              {schemes.map((s) => (
                <td key={s.id} className="px-3 py-3 font-mono text-xs tabular-nums">
                  {Math.round(s.loanShare * 100)}% (cap {formatINR(s.loanCap)})
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-3 font-medium text-ink-secondary">
                {t('calculator.cmpRate')}
              </td>
              {schemes.map((s) => (
                <td
                  key={s.id}
                  className="px-3 py-3 font-mono text-xs font-semibold text-brand-700 tabular-nums"
                >
                  {s.annualRate}% {t('units.perAnnum')}
                  {s.minRate && s.maxRate ? ` (${s.minRate}–${s.maxRate}%)` : ''}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-3 font-medium text-ink-secondary">
                {t('calculator.cmpTenure')}
              </td>
              {schemes.map((s) => (
                <td key={s.id} className="px-3 py-3 font-mono text-xs tabular-nums">
                  {s.tenureMonths} {t('units.monthsShort')}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-3 font-medium text-ink-secondary">
                {t('calculator.cmpMoratorium')}
              </td>
              {schemes.map((s) => (
                <td key={s.id} className="px-3 py-3 font-mono text-xs tabular-nums">
                  {s.moratoriumMonths} {t('units.monthsShort')}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-3 pr-3 font-medium text-ink-secondary">
                {t('calculator.cmpSource')}
              </td>
              {schemes.map((s) => (
                <td key={s.id} className="px-3 py-3">
                  <SourceBadge
                    source={s.source}
                    sourceUrl={s.sourceUrl}
                    sourceLabel={s.sourceLabel}
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      {/* Amortization Schedule (Monthly / Quarterly + CSV export) */}
      <section className="hc-surface bento-white space-y-4 rounded-[22px] border p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink-primary">{t('calculator.tableTitle')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-paper-border bg-paper-raised p-0.5">
              <button
                type="button"
                onClick={() => setTableView('monthly')}
                className={`min-h-[38px] rounded-[6px] px-3 text-xs font-medium ${
                  tableView === 'monthly' ? 'bg-brand-600 text-white' : 'text-ink-secondary'
                }`}
              >
                {t('calculator.monthlyView')}
              </button>
              <button
                type="button"
                onClick={() => setTableView('quarterly')}
                className={`min-h-[38px] rounded-[6px] px-3 text-xs font-medium ${
                  tableView === 'quarterly' ? 'bg-brand-600 text-white' : 'text-ink-secondary'
                }`}
              >
                {t('calculator.quarterlyView')}
              </button>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-base px-3.5 text-xs font-medium text-ink-primary transition-colors duration-150 ease-passbook hover:border-brand-600 hover:bg-paper-raised"
            >
              <Download className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
              <span>{t('calculator.exportCsv')}</span>
            </button>
          </div>
        </div>

        <div className="max-h-96 overflow-auto rounded-xl border border-paper-border">
          {tableView === 'monthly' ? (
            <table className="w-full min-w-[600px] text-right font-mono text-xs tabular-nums">
              <thead className="sticky top-0 bg-paper-raised font-sans text-ink-secondary">
                <tr>
                  <th className="p-2.5 text-left font-medium">{t('calculator.colMonth')}</th>
                  <th className="p-2.5 text-left font-medium">{t('calculator.colPhase')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colOpening')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colEmi')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colInterest')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colPrincipal')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colClosing')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-border">
                {schedule.schedule.map((row) => (
                  <tr
                    key={row.month}
                    className={row.phase === 'moratorium' ? 'bg-amber-50/50' : 'bg-paper-card'}
                  >
                    <td className="p-2.5 text-left font-medium">{row.month}</td>
                    <td className="p-2.5 text-left font-sans">
                      {row.phase === 'moratorium'
                        ? t('calculator.phaseMoratorium')
                        : t('calculator.phaseRepayment')}
                    </td>
                    <td className="p-2.5">{formatINR(row.openingBalance)}</td>
                    <td className="p-2.5 font-semibold text-ink-primary">
                      {formatINR(row.emi)}
                    </td>
                    <td className="p-2.5 text-[#B86A2E]">{formatINR(row.interest)}</td>
                    <td className="p-2.5 text-brand-700">{formatINR(row.principal)}</td>
                    <td className="p-2.5">{formatINR(row.closingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[600px] text-right font-mono text-xs tabular-nums">
              <thead className="sticky top-0 bg-paper-raised font-sans text-ink-secondary">
                <tr>
                  <th className="p-2.5 text-left font-medium">{t('calculator.colQuarter')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colOpening')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colEmi')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colInterest')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colPrincipal')}</th>
                  <th className="p-2.5 font-medium">{t('calculator.colClosing')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-border">
                {schedule.quarterlySchedule.map((q) => (
                  <tr key={q.quarter} className="bg-paper-card">
                    <td className="p-2.5 text-left font-medium">
                      Q{q.quarter} ({q.monthsLabel})
                    </td>
                    <td className="p-2.5">{formatINR(q.openingBalance)}</td>
                    <td className="p-2.5 font-semibold text-ink-primary">
                      {formatINR(q.totalPayment)}
                    </td>
                    <td className="p-2.5 text-[#B86A2E]">{formatINR(q.totalInterest)}</td>
                    <td className="p-2.5 text-brand-700">{formatINR(q.totalPrincipal)}</td>
                    <td className="p-2.5">{formatINR(q.closingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
