import { CalendarPlus, Clock, ExternalLink, FileCheck2, Landmark, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OFFICIAL_SOURCES } from '../../config';
import { generateRepaymentCalendarIcs } from '../../engine/calendar';
import { buildAmortizationSchedule, getQuarterlyInstalment } from '../../engine/emi';
import { formatINR } from '../../engine/format';
import type { MoratoriumMode, Partner, Scheme } from '../../engine/types';
import { useAppStore } from '../../store/useAppStore';

interface NextStepsTimelineProps {
  partner: Partner;
  scheme: Scheme | null;
  loanAmount: number;
  moratoriumMode: MoratoriumMode;
  compact?: boolean;
}

function addMonthsDisplay(base: Date, months: number): string {
  const next = new Date(base.getFullYear(), base.getMonth() + months, base.getDate());
  return next.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function addDaysDisplay(base: Date, days: number): string {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return next.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function NextStepsTimeline({
  partner,
  scheme,
  loanAmount,
  moratoriumMode,
  compact = false,
}: NextStepsTimelineProps) {
  const { t } = useTranslation();
  const showToast = useAppStore((s) => s.showToast);

  const today = new Date();
  const schemeName = scheme ? t(scheme.nameKey) : t('schemes.micro.name');
  const moratoriumMonths = scheme?.moratoriumMonths ?? 3;
  const tenureMonths = scheme?.tenureMonths ?? 36;
  const annualRate = scheme?.annualRate ?? 6.5;
  const isQuarterlyScheme = scheme?.id === 'micro' || scheme?.id === 'term' || !scheme;

  const emiSchedule = buildAmortizationSchedule({
    principal: Math.max(0, loanAmount),
    annualRate,
    tenureMonths,
    moratoriumMonths,
    moratoriumMode,
  });
  const quarterlyInstalment = getQuarterlyInstalment(emiSchedule);
  const firstRepayMonthsOffset = 1 + moratoriumMonths + (isQuarterlyScheme ? 3 : 1);

  const handleDownloadIcs = () => {
    const ics = generateRepaymentCalendarIcs({
      startDate: new Date(),
      schemeName: scheme ? scheme.name : 'Concessional Loan Scheme',
      loanAmount: Math.max(0, loanAmount),
      moratoriumMonths,
      monthlyEmi: emiSchedule.monthlyEmi,
      quarterlyInstalment,
      isQuarterlyScheme,
      partnerName: partner.name,
      partnerAddress: partner.address,
      partnerPhone: partner.phone,
      pmSurajUrl: OFFICIAL_SOURCES.pmSuraj,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'schemesaathi-repayment-plan.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(t('timeline.downloaded'));
  };

  const steps = [
    {
      idx: '01',
      icon: FileCheck2,
      date: addDaysDisplay(today, 3),
      title: t('timeline.step1Title'),
      body: t('timeline.step1Body'),
    },
    {
      idx: '02',
      icon: Send,
      date: addDaysDisplay(today, 7),
      title: t('timeline.step2Title'),
      body: t('timeline.step2Body', {
        partner: partner.name,
        phone: partner.phone,
      }),
      link: OFFICIAL_SOURCES.pmSuraj,
    },
    {
      idx: '03',
      icon: Clock,
      date: addMonthsDisplay(today, 1 + moratoriumMonths),
      title: t('timeline.step3Title'),
      body: t('timeline.step3Body', {
        months: moratoriumMonths,
        scheme: schemeName,
      }),
    },
    {
      idx: '04',
      icon: Landmark,
      date: addMonthsDisplay(today, firstRepayMonthsOffset),
      title: t('timeline.step4Title'),
      body:
        loanAmount > 0
          ? isQuarterlyScheme
            ? t('timeline.step4BodyQuarterly', {
                quarterly: formatINR(quarterlyInstalment),
                monthly: formatINR(emiSchedule.monthlyEmi),
              })
            : t('timeline.step4BodyMonthly', {
                monthly: formatINR(emiSchedule.monthlyEmi),
              })
          : t('timeline.step4BodyNoLoan'),
    },
  ];

  return (
    <section
      className={`hc-surface bento-aurora rounded-[22px] border ${
        compact ? 'p-4 sm:p-5 space-y-4' : 'p-5 sm:p-6 space-y-5'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={`${compact ? 'text-base' : 'text-lg'} font-semibold text-ink-primary`}>
            {t('timeline.title')}
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {t('timeline.subtitle', { partner: partner.name })}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadIcs}
          className="tap-target inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
        >
          <CalendarPlus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{t('timeline.downloadIcs')}</span>
        </button>
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <li
              key={step.idx}
              className="hc-surface bento-white flex flex-col justify-between gap-2 rounded-2xl border p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-brand-700 tabular-nums">
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{step.idx}</span>
                  </span>
                  <span className="rounded-[6px] border border-paper-border bg-paper-base px-2 py-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                    {step.date}
                  </span>
                </div>
                <div className="text-sm font-semibold text-ink-primary">{step.title}</div>
                <p className="text-xs leading-relaxed text-ink-secondary">{step.body}</p>
              </div>
              {step.link && (
                <a
                  href={step.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 underline decoration-brand-200 underline-offset-2 hover:text-brand-800"
                >
                  <span>PM-SURAJ Portal</span>
                  <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-[11px] text-ink-muted">{t('timeline.calendarNote')}</p>
    </section>
  );
}
