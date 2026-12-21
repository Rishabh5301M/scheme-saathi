import { useMemo, useState } from 'react';
import { Download, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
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
import {
  buildAmortizationSchedule,
  checkAffordability,
  clampMarginMoney,
  reverseFromSavings,
  reverseFromTargetEmi,
  scheduleToCsv,
  simulatePrepayment,
} from '../engine/emi';
import { formatCompactINR, formatINR, parseNumericInput } from '../engine/format';
import { calculateLoanBreakdown, recommendScheme } from '../engine/recommend';
import type { MoratoriumMode } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { SourceBadge } from '../components/common/SourceBadge';

export function CalculatorPage() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);

  const initialCost = profile.projectCost ?? 140000;
  const [cost, setCost] = useState<number>(initialCost);
  const [margin, setMargin] = useState<number>(() =>
    clampMarginMoney(initialCost, profile.marginMoney ?? 15000, config.minMarginShare),
  );
  const [moratoriumMode, setMoratoriumMode] = useState<MoratoriumMode>(config.defaultMoratoriumMode);
  const [purposeMode, setPurposeMode] = useState<'business' | 'education'>(profile.purpose);
  const [eduRate, setEduRate] = useState<number>(config.defaultEducationRatePct);
  const [eduMoratorium, setEduMoratorium] = useState<number>(config.defaultEducationMoratoriumMonths);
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
  const effectiveRate = purposeMode === 'education' ? eduRate : activeScheme?.annualRate ?? 6.5;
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

  const capHit =
    activeScheme !== null && cost * Math.min(activeScheme.loanShare, config.maxLoanShare) > activeScheme.loanCap;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {t('calculator.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t('calculator.subtitle')}</p>
      </div>

      {/* Mode switch + active scheme badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-surface-border bg-white p-1">
          <button
            type="button"
            onClick={() => {
              setPurposeMode('business');
              setTenureOverride(null);
            }}
            className={`tap-target rounded-lg px-4 py-1.5 text-sm font-semibold ${
              purposeMode === 'business' ? 'bg-brand-600 text-white' : 'text-slate-700'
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
            className={`tap-target rounded-lg px-4 py-1.5 text-sm font-semibold ${
              purposeMode === 'education' ? 'bg-indigo-600 text-white' : 'text-slate-700'
            }`}
          >
            {t('schemes.education.name')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800">
            <Sparkles className="h-3.5 w-3.5" />
            {t('calculator.activeScheme')}:{' '}
            {activeScheme ? t(activeScheme.nameKey) : t('result.outcomeNotCovered')}
          </span>
          {activeScheme && <SourceBadge source={activeScheme.source} />}
          {capHit && activeScheme && (
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
              {t('calculator.capApplied', { cap: formatINR(activeScheme.loanCap) })}
            </span>
          )}
        </div>
      </div>

      {/* Sliders + Summary Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <section className="hc-surface lg:col-span-5 rounded-2xl border border-surface-border bg-white p-5 space-y-5 shadow-sm">
          {/* Cost slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-cost" className="text-sm font-bold text-slate-900">
                {t('calculator.projectCost')}
              </label>
              <span className="text-base font-extrabold text-brand-700">{formatINR(cost)}</span>
            </div>
            <input
              id="calc-cost"
              type="range"
              min={20000}
              max={purposeMode === 'education' ? config.defaultEducationCostCeiling : 5200000}
              step={10000}
              value={cost}
              onChange={(e) => handleCostChange(Number(e.target.value))}
              className="w-full accent-brand-600 h-2 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>₹20,000</span>
              <button
                type="button"
                onClick={() => handleCostChange(config.microCostCeiling)}
                className="font-bold text-brand-700 underline"
              >
                {formatINR(config.microCostCeiling)}
              </button>
              <button
                type="button"
                onClick={() => handleCostChange(config.microCostCeiling + 1)}
                className="font-bold text-saffron-700 underline"
              >
                {formatINR(config.microCostCeiling + 1)}
              </button>
              <span>{formatCompactINR(purposeMode === 'education' ? config.defaultEducationCostCeiling : 5200000)}</span>
            </div>
            <p className="text-xs text-slate-500">{t('calculator.crossingHint')}</p>
          </div>

          {/* Margin slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-margin" className="text-sm font-bold text-slate-900">
                {t('calculator.marginMoney')}
              </label>
              <span className="text-base font-extrabold text-slate-900">{formatINR(safeMargin)}</span>
            </div>
            <input
              id="calc-margin"
              type="range"
              min={Math.round(cost * config.minMarginShare)}
              max={Math.max(Math.round(cost * 0.5), Math.round(cost * config.minMarginShare))}
              step={1000}
              value={safeMargin}
              onChange={(e) => {
                const v = clampMarginMoney(cost, Number(e.target.value), config.minMarginShare);
                setMargin(v);
                updateProfile({ marginMoney: v });
              }}
              className="w-full accent-brand-600 h-2 cursor-pointer"
            />
          </div>

          {/* Tenure slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="calc-tenure" className="text-sm font-bold text-slate-900">
                {t('calculator.tenureMonths')}
              </label>
              <span className="text-base font-extrabold text-slate-900">
                {effectiveTenure} {t('units.monthsShort')}
              </span>
            </div>
            <input
              id="calc-tenure"
              type="range"
              min={12}
              max={120}
              step={3}
              value={effectiveTenure}
              onChange={(e) => setTenureOverride(Number(e.target.value))}
              className="w-full accent-brand-600 h-2 cursor-pointer"
            />
          </div>

          {/* Education-specific assumed sliders */}
          {purposeMode === 'education' && (
            <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900">{t('schemes.education.name')}</span>
                <SourceBadge source="assumption" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <label htmlFor="edu-rate-slider">{t('calculator.eduRate')}</label>
                  <span>{eduRate.toFixed(1)}%</span>
                </div>
                <input
                  id="edu-rate-slider"
                  type="range"
                  min={6.5}
                  max={15.0}
                  step={0.5}
                  value={eduRate}
                  onChange={(e) => setEduRate(Number(e.target.value))}
                  className="w-full accent-amber-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <label htmlFor="edu-mor-slider">{t('calculator.eduMoratorium')}</label>
                  <span>{eduMoratorium} {t('units.monthsShort')}</span>
                </div>
                <input
                  id="edu-mor-slider"
                  type="range"
                  min={3}
                  max={12}
                  step={1}
                  value={eduMoratorium}
                  onChange={(e) => setEduMoratorium(Number(e.target.value))}
                  className="w-full accent-amber-600"
                />
              </div>
            </div>
          )}

          {/* Moratorium mode toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">{t('calculator.moratoriumMode')}</span>
              <SourceBadge source="assumption" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMoratoriumMode('interest-only')}
                className={`tap-target rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                  moratoriumMode === 'interest-only'
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-surface-border bg-white text-slate-700'
                }`}
              >
                {t('calculator.interestOnly')}
              </button>
              <button
                type="button"
                onClick={() => setMoratoriumMode('accruing')}
                className={`tap-target rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                  moratoriumMode === 'accruing'
                    ? 'border-brand-600 bg-brand-50 text-brand-800'
                    : 'border-surface-border bg-white text-slate-700'
                }`}
              >
                {t('calculator.accruing')}
              </button>
            </div>
          </div>
        </section>

        {/* Live Outputs + Affordability Gauge + Charts */}
        <section className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="hc-surface rounded-2xl border border-brand-200 bg-brand-50 p-4">
              <div className="text-xs font-medium text-brand-800">{t('calculator.monthlyEmi')}</div>
              <div className="mt-1 text-2xl font-extrabold text-brand-900">
                {formatINR(schedule.monthlyEmi)}
              </div>
            </div>
            <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
              <div className="text-xs font-medium text-slate-500">{t('result.loanAmount')}</div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {formatINR(breakdown.loanAmount)}
              </div>
            </div>
            <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
              <div className="text-xs font-medium text-slate-500">{t('calculator.totalInterest')}</div>
              <div className="mt-1 text-xl font-extrabold text-saffron-700">
                {formatINR(schedule.totalInterest)}
              </div>
            </div>
            <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
              <div className="text-xs font-medium text-slate-500">{t('calculator.totalPayable')}</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatINR(schedule.totalPayable)}
              </div>
            </div>
            <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
              <div className="text-xs font-medium text-slate-500">{t('calculator.repaymentMonths')}</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {effectiveMoratorium} {t('units.monthsShort')} + {schedule.repaymentMonths} {t('units.monthsShort')}
              </div>
            </div>
            <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
              <div className="text-xs font-medium text-slate-500">{t('calculator.effectivePrincipal')}</div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatINR(schedule.effectivePrincipalAfterMoratorium)}
              </div>
            </div>
          </div>

          {/* Affordability Gauge */}
          <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                {t('calculator.affordabilityTitle')}
              </span>
              <SourceBadge source="assumption" />
            </div>
            {affordability.monthlyIncome > 0 ? (
              <>
                <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={`h-full transition-all ${
                      affordability.withinLimit ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.min(100, affordability.emiRatioPct)}%` }}
                  />
                </div>
                <div
                  className={`flex items-start gap-2 text-xs font-semibold ${
                    affordability.withinLimit ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {affordability.withinLimit ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>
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
              </>
            ) : (
              <p className="text-xs text-slate-600">{t('calculator.affordabilityNoIncome')}</p>
            )}
          </div>

          {/* Recharts visualizations */}
          <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4 space-y-4">
            <h2 className="text-base font-bold text-slate-900">{t('calculator.chartTitle')}</h2>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.slice(0, 24)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD2" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis width={68} tick={{ fontSize: 10 }} tickFormatter={(v: number) => formatINR(v)} />
                    <Tooltip formatter={(v: number) => formatINR(v)} />
                    <Legend />
                    <Bar dataKey="principal" name={t('calculator.principalLabel')} stackId="a" fill="#0F5C5C" />
                    <Bar dataKey="interest" name={t('calculator.interestLabel')} stackId="a" fill="#D97706" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD2" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis width={82} tick={{ fontSize: 10 }} tickFormatter={(v: number) => formatINR(v)} />
                    <Tooltip formatter={(v: number) => formatINR(v)} />
                    <Area
                      type="monotone"
                      dataKey="balance"
                      name={t('calculator.balanceLabel')}
                      stroke="#0F5C5C"
                      fill="#D4ECEC"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Prepayment What-If + Reverse Calculators */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('calculator.prepayTitle')}</h2>
            <p className="text-xs text-slate-600">{t('calculator.prepaySubtitle')}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="prepay-extra" className="block text-xs font-bold text-slate-700">
                {t('calculator.prepayExtra')}
              </label>
              <input
                id="prepay-extra"
                type="number"
                min={0}
                value={prepayExtra}
                onChange={(e) => setPrepayExtra(parseNumericInput(e.target.value) ?? 0)}
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label htmlFor="prepay-month" className="block text-xs font-bold text-slate-700">
                {t('calculator.prepayMonth')}
              </label>
              <input
                id="prepay-month"
                type="number"
                min={1}
                max={schedule.tenureMonths}
                value={prepayMonth}
                onChange={(e) =>
                  setPrepayMonth(Math.max(1, Math.min(schedule.tenureMonths, Number(e.target.value) || 1)))
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm font-semibold"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-emerald-50 p-3 text-center">
              <div className="text-[11px] font-medium text-emerald-800">{t('calculator.prepayMonthsSaved')}</div>
              <div className="text-xl font-extrabold text-emerald-900">
                {prepayResult.monthsSaved} {t('units.monthsShort')}
              </div>
            </div>
            <div className="rounded-xl bg-brand-50 p-3 text-center">
              <div className="text-[11px] font-medium text-brand-800">{t('calculator.prepayInterestSaved')}</div>
              <div className="text-base font-extrabold text-brand-900">
                {formatINR(prepayResult.interestSaved)}
              </div>
            </div>
            <div className="rounded-xl bg-surface-base p-3 text-center">
              <div className="text-[11px] font-medium text-slate-600">{t('calculator.prepayNewDuration')}</div>
              <div className="text-xl font-extrabold text-slate-900">
                {prepayResult.newTotalMonths} {t('units.monthsShort')}
              </div>
            </div>
          </div>
        </section>

        <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">{t('calculator.reverseTitle')}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-surface-border bg-surface-base p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-brand-800">{t('calculator.reverseSavingsTitle')}</h3>
              <label htmlFor="rev-savings" className="block text-[11px] text-slate-600">
                {t('calculator.reverseSavingsInput')}
              </label>
              <input
                id="rev-savings"
                type="number"
                min={0}
                value={revSavings}
                onChange={(e) => setRevSavings(parseNumericInput(e.target.value) ?? 0)}
                className="tap-target w-full rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-sm font-semibold"
              />
              <div className="text-xs space-y-0.5 pt-1">
                <div>
                  {t('calculator.reverseMaxCost')}: <strong>{formatINR(revSavingsRes.maxProjectCost)}</strong>
                </div>
                <div>
                  {t('calculator.reverseMaxLoan')}: <strong>{formatINR(revSavingsRes.loanAmount)}</strong>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-surface-border bg-surface-base p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-saffron-700">{t('calculator.reverseEmiTitle')}</h3>
              <label htmlFor="rev-emi" className="block text-[11px] text-slate-600">
                {t('calculator.reverseEmiInput')}
              </label>
              <input
                id="rev-emi"
                type="number"
                min={0}
                value={revTargetEmi}
                onChange={(e) => setRevTargetEmi(parseNumericInput(e.target.value) ?? 0)}
                className="tap-target w-full rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-sm font-semibold"
              />
              <div className="text-xs space-y-0.5 pt-1">
                <div>
                  {t('calculator.reverseMaxLoan')}: <strong>{formatINR(revEmiRes.maxLoan)}</strong>
                </div>
                <div>
                  {t('calculator.reverseMinMargin')}: <strong>{formatINR(revEmiRes.minMarginNeeded)}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Side-by-side Scheme Comparison Table */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-3 overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-900">{t('calculator.comparisonTitle')}</h2>
        <table className="w-full min-w-[540px] text-left text-sm">
          <thead>
            <tr className="border-b border-surface-border text-xs uppercase text-slate-500">
              <th className="py-2 pr-3">{t('calculator.colMetric')}</th>
              {schemes.map((s) => (
                <th key={s.id} className="py-2 px-3 font-bold text-slate-900">
                  {t(s.nameKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-slate-600">{t('calculator.cmpCostRange')}</td>
              {schemes.map((s) => (
                <td key={s.id} className="py-2.5 px-3">
                  {formatCompactINR(s.minCost)} – {formatCompactINR(s.maxCost)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-slate-600">{t('calculator.cmpLoanShare')}</td>
              {schemes.map((s) => (
                <td key={s.id} className="py-2.5 px-3">
                  {Math.round(s.loanShare * 100)}% (cap {formatINR(s.loanCap)})
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-slate-600">{t('calculator.cmpRate')}</td>
              {schemes.map((s) => (
                <td key={s.id} className="py-2.5 px-3 font-bold text-brand-700">
                  {s.annualRate}% {t('units.perAnnum')}
                  {s.minRate && s.maxRate ? ` (${s.minRate}–${s.maxRate}%)` : ''}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-slate-600">{t('calculator.cmpTenure')}</td>
              {schemes.map((s) => (
                <td key={s.id} className="py-2.5 px-3">{s.tenureMonths} {t('units.monthsShort')}</td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-slate-600">{t('calculator.cmpMoratorium')}</td>
              {schemes.map((s) => (
                <td key={s.id} className="py-2.5 px-3">{s.moratoriumMonths} {t('units.monthsShort')}</td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-semibold text-slate-600">{t('calculator.cmpSource')}</td>
              {schemes.map((s) => (
                <td key={s.id} className="py-2.5 px-3">
                  <SourceBadge source={s.source} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      {/* Amortization Schedule (Monthly / Quarterly + CSV export) */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">{t('calculator.tableTitle')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-surface-border bg-surface-base p-0.5">
              <button
                type="button"
                onClick={() => setTableView('monthly')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                  tableView === 'monthly' ? 'bg-brand-600 text-white' : 'text-slate-700'
                }`}
              >
                {t('calculator.monthlyView')}
              </button>
              <button
                type="button"
                onClick={() => setTableView('quarterly')}
                className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold ${
                  tableView === 'quarterly' ? 'bg-brand-600 text-white' : 'text-slate-700'
                }`}
              >
                {t('calculator.quarterlyView')}
              </button>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100"
            >
              <Download className="h-4 w-4" />
              <span>{t('calculator.exportCsv')}</span>
            </button>
          </div>
        </div>

        <div className="max-h-96 overflow-auto rounded-xl border border-surface-border">
          {tableView === 'monthly' ? (
            <table className="w-full min-w-[600px] text-right text-xs">
              <thead className="sticky top-0 bg-surface-muted text-slate-700">
                <tr>
                  <th className="p-2.5 text-left">{t('calculator.colMonth')}</th>
                  <th className="p-2.5 text-left">{t('calculator.colPhase')}</th>
                  <th className="p-2.5">{t('calculator.colOpening')}</th>
                  <th className="p-2.5">{t('calculator.colEmi')}</th>
                  <th className="p-2.5">{t('calculator.colInterest')}</th>
                  <th className="p-2.5">{t('calculator.colPrincipal')}</th>
                  <th className="p-2.5">{t('calculator.colClosing')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {schedule.schedule.map((row) => (
                  <tr
                    key={row.month}
                    className={row.phase === 'moratorium' ? 'bg-amber-50/60' : 'bg-white'}
                  >
                    <td className="p-2 text-left font-semibold">{row.month}</td>
                    <td className="p-2 text-left">
                      {row.phase === 'moratorium'
                        ? t('calculator.phaseMoratorium')
                        : t('calculator.phaseRepayment')}
                    </td>
                    <td className="p-2">{formatINR(row.openingBalance)}</td>
                    <td className="p-2 font-semibold">{formatINR(row.emi)}</td>
                    <td className="p-2 text-saffron-700">{formatINR(row.interest)}</td>
                    <td className="p-2 text-brand-700">{formatINR(row.principal)}</td>
                    <td className="p-2">{formatINR(row.closingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[600px] text-right text-xs">
              <thead className="sticky top-0 bg-surface-muted text-slate-700">
                <tr>
                  <th className="p-2.5 text-left">{t('calculator.colQuarter')}</th>
                  <th className="p-2.5">{t('calculator.colOpening')}</th>
                  <th className="p-2.5">{t('calculator.colEmi')}</th>
                  <th className="p-2.5">{t('calculator.colInterest')}</th>
                  <th className="p-2.5">{t('calculator.colPrincipal')}</th>
                  <th className="p-2.5">{t('calculator.colClosing')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {schedule.quarterlySchedule.map((q) => (
                  <tr key={q.quarter} className="bg-white">
                    <td className="p-2 text-left font-semibold">
                      Q{q.quarter} ({q.monthsLabel})
                    </td>
                    <td className="p-2">{formatINR(q.openingBalance)}</td>
                    <td className="p-2 font-semibold">{formatINR(q.totalPayment)}</td>
                    <td className="p-2 text-saffron-700">{formatINR(q.totalInterest)}</td>
                    <td className="p-2 text-brand-700">{formatINR(q.totalPrincipal)}</td>
                    <td className="p-2">{formatINR(q.closingBalance)}</td>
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
