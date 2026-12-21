import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  FileCheck2,
  MapPin,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import personasData from '../data/personas.json';
import { buildAmortizationSchedule } from '../engine/emi';
import { formatINR } from '../engine/format';
import { calculateLoanBreakdown, recommendScheme } from '../engine/recommend';
import type { Persona } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { ReadAloudButton } from '../components/common/ReadAloudButton';
import { SourceBadge } from '../components/common/SourceBadge';

const personas = personasData as Persona[];

export function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const loadPersonaProfile = useAppStore((s) => s.loadPersonaProfile);
  const resetTour = useAppStore((s) => s.resetTour);

  const [sampleCost, setSampleCost] = useState<number>(config.microCostCeiling);

  const micro = schemes.find((s) => s.id === 'micro');
  const term = schemes.find((s) => s.id === 'term');

  const previewRec = useMemo(
    () =>
      recommendScheme(
        {
          purpose: 'business',
          projectCost: sampleCost,
          annualFamilyIncome: 240000,
          category: 'SC',
        },
        config,
        schemes,
      ),
    [sampleCost, config, schemes],
  );

  const previewScheme = previewRec.scheme ?? micro ?? null;
  const previewBreakdown = useMemo(() => {
    if (!previewScheme) return { loanAmount: 0, marginRequired: sampleCost };
    return calculateLoanBreakdown(sampleCost, previewScheme, config);
  }, [sampleCost, previewScheme, config]);

  const previewEmi = useMemo(() => {
    if (!previewScheme || previewBreakdown.loanAmount <= 0) return null;
    return buildAmortizationSchedule({
      principal: previewBreakdown.loanAmount,
      annualRate: previewScheme.annualRate,
      tenureMonths: previewScheme.tenureMonths,
      moratoriumMonths: previewScheme.moratoriumMonths,
      moratoriumMode: config.defaultMoratoriumMode,
    });
  }, [previewScheme, previewBreakdown.loanAmount, config.defaultMoratoriumMode]);

  const previewCapHit =
    previewScheme !== null &&
    sampleCost * Math.min(previewScheme.loanShare, config.maxLoanShare) > previewScheme.loanCap;

  const handleLoadPersona = async (persona: Persona) => {
    await loadPersonaProfile(persona.profile, t(persona.nameKey));
    navigate('/result');
  };

  return (
    <div className="space-y-12 md:space-y-16">
      {/* Asymmetric Passbook Hero */}
      <section className="grid grid-cols-1 items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-12 lg:pt-6">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/about"
              className="text-xs font-medium text-ink-secondary underline decoration-paper-rule underline-offset-4 transition-colors duration-150 ease-passbook hover:text-ink-primary"
            >
              {t('landing.eyebrow')}
            </Link>
          </div>

          <h1 className="max-w-2xl text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-ink-primary sm:text-5xl">
            {t('landing.heroTitle')}
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {t('landing.heroSubtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/start"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 text-sm font-medium text-white transition-colors duration-150 ease-passbook hover:bg-brand-700"
            >
              <span>{t('landing.startForm')}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <Link
              to="/chat"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-paper-border bg-paper-card px-5 text-sm font-medium text-ink-primary transition-colors duration-150 ease-passbook hover:bg-paper-raised"
            >
              <MessageSquare className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
              <span>{t('landing.startChat')}</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ReadAloudButton text={`${t('landing.heroTitle')}. ${t('landing.heroSubtitle')}`} />
            <Link
              to="/consent"
              className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-medium text-ink-secondary underline decoration-paper-rule underline-offset-4 transition-colors duration-150 ease-passbook hover:text-ink-primary"
            >
              <ShieldCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
              <span>{t('landing.startConsentFirst')}</span>
            </Link>
          </div>
        </div>

        {/* Right Moment: Interactive Scheme Passbook Preview Card */}
        <div className="lg:col-span-5">
          <div className="hc-surface rounded-2xl border border-paper-border bg-paper-card p-6 shadow-[0_8px_24px_rgba(31,27,22,0.06)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted tabular-nums">01</span>
                  <h2 className="text-base font-semibold text-ink-primary">
                    {t('landing.passbookTitle')}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">{t('landing.passbookSub')}</p>
              </div>
              {previewScheme && <SourceBadge source={previewScheme.source} />}
            </div>

            {/* Sample cost toggle */}
            <div
              role="group"
              aria-label={t('landing.passbookCost')}
              className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-paper-border bg-paper-raised p-1"
            >
              <button
                type="button"
                aria-pressed={sampleCost === config.microCostCeiling}
                onClick={() => setSampleCost(config.microCostCeiling)}
                className={`min-h-[40px] rounded-[6px] px-2 font-mono text-xs font-medium tabular-nums transition-colors duration-150 ease-passbook ${
                  sampleCost === config.microCostCeiling
                    ? 'bg-paper-card text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t('landing.passbookMicroSample')}
              </button>
              <button
                type="button"
                aria-pressed={sampleCost === 650000}
                onClick={() => setSampleCost(650000)}
                className={`min-h-[40px] rounded-[6px] px-2 font-mono text-xs font-medium tabular-nums transition-colors duration-150 ease-passbook ${
                  sampleCost === 650000
                    ? 'bg-paper-card text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {t('landing.passbookTermSample')}
              </button>
            </div>

            <div className="passbook-rule my-4" />

            {/* Scheme heading */}
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-ink-primary">
                {previewScheme ? t(previewScheme.nameKey) : '—'}
              </span>
              {previewCapHit && previewScheme && (
                <span className="font-mono text-xs text-amber-800 tabular-nums">
                  {t('landing.passbookCapNote', { cap: formatINR(previewScheme.loanCap) })}
                </span>
              )}
            </div>

            {/* Ledger lines */}
            <dl className="divide-y divide-dashed divide-paper-rule text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t('landing.passbookCost')}</dt>
                <dd className="font-mono font-medium text-ink-primary tabular-nums">
                  {formatINR(sampleCost)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t('landing.passbookLoan')}</dt>
                <dd className="font-mono text-lg font-semibold text-brand-700 tabular-nums">
                  {formatINR(previewBreakdown.loanAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t('landing.passbookMargin')}</dt>
                <dd className="font-mono font-medium text-ink-primary tabular-nums">
                  {formatINR(previewBreakdown.marginRequired)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t('landing.passbookRate')}</dt>
                <dd className="font-mono font-medium text-ink-primary tabular-nums">
                  {previewScheme
                    ? `${previewScheme.annualRate.toFixed(1)}% ${t('units.perAnnum')}`
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t('landing.passbookTenure')}</dt>
                <dd className="font-mono font-medium text-ink-primary tabular-nums">
                  {previewScheme
                    ? `${previewScheme.tenureMonths} ${t('units.monthsShort')} (${previewScheme.moratoriumMonths} ${t('units.monthsShort')})`
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-secondary">{t('landing.passbookEstEmi')}</dt>
                <dd className="font-mono font-semibold text-ink-primary tabular-nums">
                  {previewEmi ? formatINR(previewEmi.monthlyEmi) : '—'}
                </dd>
              </div>
            </dl>

            <div className="passbook-rule mt-2 pt-4">
              <Link
                to="/calculator"
                className="inline-flex min-h-[44px] w-full items-center justify-between rounded-lg border border-paper-border bg-paper-base px-4 text-sm font-medium text-ink-primary transition-colors duration-150 ease-passbook hover:bg-paper-raised"
              >
                <span className="inline-flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span>{t('landing.passbookExplore')}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Scheme Figures Ledger Strip */}
      <section
        aria-label={t('landing.quickStatsTitle')}
        className="hc-surface grid grid-cols-2 rounded-2xl border border-paper-border bg-paper-card lg:grid-cols-4"
      >
        {[
          { idx: '01', label: t('landing.statIncome'), value: formatINR(config.incomeLimitAnnual) },
          {
            idx: '02',
            label: t('landing.statMicro'),
            value: formatINR(micro?.loanCap ?? 125000),
          },
          {
            idx: '03',
            label: t('landing.statTerm'),
            value: formatINR(term?.loanCap ?? 4500000),
          },
          {
            idx: '04',
            label: t('landing.statMargin'),
            value: `${Math.round(config.minMarginShare * 100)}%`,
          },
        ].map((stat, i) => (
          <div
            key={stat.idx}
            className={`px-4 py-5 sm:p-6 ${
              i % 2 === 1 ? 'border-l border-paper-border' : ''
            } ${i >= 2 ? 'border-t border-paper-border lg:border-t-0' : ''} ${
              i > 0 ? 'lg:border-l lg:border-paper-border' : ''
            }`}
          >
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="font-mono tabular-nums">{stat.idx}</span>
              <span>{stat.label}</span>
            </div>
            <div className="mt-2 font-mono text-lg font-medium tracking-tight text-ink-primary tabular-nums sm:text-2xl">
              {stat.value}
            </div>
          </div>
        ))}
      </section>

      {/* Sample Profiles as Passbook Rows */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-ink-primary sm:text-2xl">
              {t('landing.tryPersonaTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{t('landing.tryPersonaSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={resetTour}
            className="tap-target rounded-lg border border-paper-border bg-paper-card px-3.5 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:bg-paper-raised hover:text-ink-primary"
          >
            {t('tour.badge')}
          </button>
        </div>

        <div className="hc-surface divide-y divide-dashed divide-paper-rule rounded-2xl border border-paper-border bg-paper-card">
          {personas.map((persona, index) => {
            const idxLabel = String(index + 1).padStart(2, '0');
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => void handleLoadPersona(persona)}
                className="flex min-h-[72px] w-full flex-col gap-3 p-5 text-left transition-colors duration-150 ease-passbook hover:bg-paper-raised/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4 sm:items-center">
                  <span className="mt-0.5 font-mono text-xs text-ink-muted tabular-nums sm:mt-0">
                    {idxLabel}
                  </span>
                  <div className="min-w-0">
                    <div className="text-base font-medium text-ink-primary">
                      {t(persona.nameKey)}
                    </div>
                    <p className="mt-0.5 text-sm text-ink-secondary">{t(persona.roleKey)}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 pl-8 sm:justify-end sm:pl-0">
                  <span className="rounded-[6px] border border-paper-border bg-paper-base px-2.5 py-1 text-xs font-medium text-ink-secondary">
                    {t(persona.expectedSchemeKey)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                    <span>{t('landing.loadPersona')}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3 Calm Trust Notes */}
      <section className="grid grid-cols-1 gap-8 border-t border-paper-border pt-8 md:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-ink-primary">
            <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.5} />
            <h3 className="text-base font-medium">{t('landing.trust1Title')}</h3>
          </div>
          <p className="text-sm leading-relaxed text-ink-secondary">{t('landing.trust1Body')}</p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-ink-primary">
            <FileCheck2 className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.5} />
            <h3 className="text-base font-medium">{t('landing.trust2Title')}</h3>
          </div>
          <p className="text-sm leading-relaxed text-ink-secondary">{t('landing.trust2Body')}</p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-ink-primary">
            <MapPin className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.5} />
            <h3 className="text-base font-medium">{t('landing.trust3Title')}</h3>
          </div>
          <p className="text-sm leading-relaxed text-ink-secondary">{t('landing.trust3Body')}</p>
        </div>
      </section>
    </div>
  );
}
