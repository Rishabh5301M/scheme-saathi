import { useMemo, useState, type CSSProperties } from 'react';
import { TrendingDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { compareWithInformalLoan } from '../../engine/emi';
import { formatINR } from '../../engine/format';
import type { MoratoriumMode } from '../../engine/types';
import { SourceBadge } from './SourceBadge';

interface InformalLoanCardProps {
  principal: number;
  tenureMonths: number;
  schemeName: string;
  schemeRate: number;
  schemeMonthlyEmi: number;
  schemeTotalInterest: number;
  moratoriumMonths?: number;
  moratoriumMode?: MoratoriumMode;
}

function rangeStyle(value: number, min: number, max: number): CSSProperties {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return { '--range-progress': `${Math.max(0, Math.min(100, pct))}%` } as CSSProperties;
}

export function InformalLoanCard({
  principal,
  tenureMonths,
  schemeName,
  schemeRate,
  schemeMonthlyEmi,
  schemeTotalInterest,
  moratoriumMonths = 0,
  moratoriumMode = 'interest-only',
}: InformalLoanCardProps) {
  const { t } = useTranslation();
  const [informalRate, setInformalRate] = useState<number>(36);

  const comparison = useMemo(
    () =>
      compareWithInformalLoan({
        principal,
        tenureMonths,
        schemeRate,
        schemeMonthlyEmi,
        schemeTotalInterest,
        informalAnnualRate: informalRate,
        moratoriumMonths,
        moratoriumMode,
      }),
    [
      principal,
      tenureMonths,
      schemeRate,
      schemeMonthlyEmi,
      schemeTotalInterest,
      informalRate,
      moratoriumMonths,
      moratoriumMode,
    ],
  );

  if (principal <= 0) return null;

  return (
    <section className="hc-surface bento-white space-y-5 rounded-[22px] border p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-ink-primary">{t('informal.title')}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
            {t('informal.subtitle', {
              amount: formatINR(principal),
              months: tenureMonths,
            })}
          </p>
        </div>
        <SourceBadge source="assumption" />
      </div>

      {/* Rate slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <label htmlFor="informal-rate-slider" className="font-medium text-ink-primary">
            {t('informal.sliderLabel')}
          </label>
          <span className="font-mono font-semibold text-amber-800 tabular-nums">
            {informalRate}% {t('units.perAnnum')}
          </span>
        </div>
        <input
          id="informal-rate-slider"
          type="range"
          min={18}
          max={60}
          step={1}
          value={informalRate}
          style={rangeStyle(informalRate, 18, 60)}
          onChange={(e) => setInformalRate(Number(e.target.value))}
          className="slider-passbook slider-amber w-full"
        />
        <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
          <span>18%</span>
          <span>36%</span>
          <span>60%</span>
        </div>
        <p className="text-xs text-ink-muted">{t('informal.helperNote')}</p>
      </div>

      {/* Side-by-side comparison */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="bento-mint rounded-[18px] border p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-brand-800">{schemeName}</span>
            <span className="font-mono text-xs font-medium text-brand-700 tabular-nums">
              {schemeRate}% {t('units.perAnnum')}
            </span>
          </div>
          <div className="passbook-rule" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-secondary">{t('informal.monthlyEmi')}</span>
            <span className="font-mono text-sm font-semibold text-brand-900 tabular-nums">
              {formatINR(comparison.schemeMonthlyEmi)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-secondary">{t('informal.totalInterest')}</span>
            <span className="font-mono text-sm font-semibold text-brand-900 tabular-nums">
              {formatINR(comparison.schemeTotalInterest)}
            </span>
          </div>
        </div>

        <div className="rounded-[18px] border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-900">
              {t('informal.moneylenderLabel')}
            </span>
            <span className="font-mono text-xs font-medium text-amber-800 tabular-nums">
              {informalRate}% {t('units.perAnnum')}
            </span>
          </div>
          <div className="border-t border-dashed border-amber-300" />
          <div className="flex items-center justify-between text-xs">
            <span className="text-amber-900/80">{t('informal.monthlyEmi')}</span>
            <span className="font-mono text-sm font-semibold text-amber-950 tabular-nums">
              {formatINR(comparison.informalMonthlyEmi)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-amber-900/80">{t('informal.totalInterest')}</span>
            <span className="font-mono text-sm font-semibold text-amber-950 tabular-nums">
              {formatINR(comparison.informalTotalInterest)}
            </span>
          </div>
        </div>
      </div>

      {/* Savings highlight */}
      <div className="bento-aurora flex flex-wrap items-center justify-between gap-3 rounded-[18px] border p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
            <TrendingDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs font-medium text-ink-secondary">{t('informal.savingsLabel')}</div>
            <div className="font-mono text-lg font-semibold text-brand-900 tabular-nums sm:text-xl">
              {t('informal.youSaveTotal', { amount: formatINR(comparison.interestSaved) })}
            </div>
          </div>
        </div>
        <div className="font-mono text-xs font-medium text-ink-secondary tabular-nums">
          {t('informal.monthlySavings', { amount: formatINR(comparison.monthlyDifference) })}
        </div>
      </div>
    </section>
  );
}
