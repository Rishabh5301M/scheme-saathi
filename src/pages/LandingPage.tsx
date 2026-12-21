import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  FileCheck2,
  GraduationCap,
  MapPin,
  MessageSquare,
  Scissors,
  ShieldCheck,
  Store,
  Utensils,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import faqData from '../data/faq.json';
import personasData from '../data/personas.json';
import { buildAmortizationSchedule } from '../engine/emi';
import { formatINR } from '../engine/format';
import { calculateLoanBreakdown, recommendScheme } from '../engine/recommend';
import type { FaqItem, Persona } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { FaqAccordion } from '../components/common/FaqAccordion';
import { ReadAloudButton } from '../components/common/ReadAloudButton';
import { SourceBadge } from '../components/common/SourceBadge';

const personas = personasData as Persona[];
const topFaqItems = (faqData as FaqItem[]).slice(0, 5);

const PERSONA_ICONS = {
  persona_street_vendor: Utensils,
  persona_tailor: Scissors,
  persona_student: GraduationCap,
  persona_over_income: Store,
} as const;

function useTypewriterCycle(tracks: string[]): string {
  const [text, setText] = useState(tracks[0] ?? '');

  useEffect(() => {
    if (tracks.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setText(tracks[0]);
      return;
    }

    let trackIdx = 0;
    let charIdx = tracks[0].length;
    let deleting = true;
    let timerId = 0;

    const tick = () => {
      const current = tracks[trackIdx] ?? '';
      if (deleting) {
        charIdx = Math.max(0, charIdx - 1);
        setText(current.slice(0, charIdx));
        if (charIdx === 0) {
          deleting = false;
          trackIdx = (trackIdx + 1) % tracks.length;
          timerId = window.setTimeout(tick, 220);
        } else {
          timerId = window.setTimeout(tick, 28);
        }
      } else {
        charIdx = Math.min(current.length, charIdx + 1);
        setText(current.slice(0, charIdx));
        if (charIdx === current.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 1800);
        } else {
          timerId = window.setTimeout(tick, 52);
        }
      }
    };

    setText(tracks[0]);
    timerId = window.setTimeout(tick, 1800);
    return () => window.clearTimeout(timerId);
  }, [tracks]);

  return text;
}

export function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const loadPersonaProfile = useAppStore((s) => s.loadPersonaProfile);
  const resetTour = useAppStore((s) => s.resetTour);

  const [sampleCost, setSampleCost] = useState<number>(config.microCostCeiling);

  const rawTracks = t('landing.eyebrowTracks', { returnObjects: true });
  const eyebrowTracks = useMemo(
    () => (Array.isArray(rawTracks) ? rawTracks.map(String) : ['ENTREPRENEURS']),
    [rawTracks],
  );
  const typedTrack = useTypewriterCycle(eyebrowTracks);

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

  const uncappedLoan = previewScheme
    ? Math.round(sampleCost * Math.min(previewScheme.loanShare, config.maxLoanShare))
    : 0;
  const previewCapHit = previewScheme !== null && uncappedLoan > previewScheme.loanCap;

  const handleLoadPersona = async (persona: Persona) => {
    await loadPersonaProfile(persona.profile, t(persona.nameKey));
    navigate('/result');
  };

  return (
    <div className="space-y-14 md:space-y-20">
      {/* Asymmetric Passbook Hero with subtle ledger grid background */}
      <section className="relative -mx-4 px-4 pb-6 pt-4 sm:-mx-6 sm:px-6 lg:pt-8">
        <div
          aria-hidden="true"
          className="hero-ledger-grid pointer-events-none absolute inset-0"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Thematic typewriter mono eyebrow */}
            <div className="inline-flex min-h-[24px] items-center gap-1.5 font-mono text-xs font-medium tracking-[0.04em] text-brand-700">
              <span>{t('landing.eyebrowPrefix')}</span>
              <span className="text-ink-primary">
                {typedTrack}
                <span aria-hidden="true" className="blink-cursor ml-0.5 text-brand-600">
                  _
                </span>
              </span>
            </div>

            <h1 className="max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.025em] text-ink-primary sm:text-5xl">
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
                className="tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-paper-border bg-paper-card px-5 text-sm font-medium text-ink-primary transition-colors duration-150 ease-passbook hover:border-brand-600 hover:bg-paper-raised"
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
            <div className="hc-surface rounded-2xl border border-paper-border bg-paper-card p-6 shadow-[0_12px_32px_rgba(31,27,22,0.07)]">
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
                      ? 'bg-paper-card text-ink-primary shadow-[0_1px_2px_rgba(31,27,22,0.06)]'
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
                      ? 'bg-paper-card text-ink-primary shadow-[0_1px_2px_rgba(31,27,22,0.06)]'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {t('landing.passbookTermSample')}
                </button>
              </div>

              <div className="passbook-rule my-4" />

              {/* Animated value group keyed on sampleCost */}
              <div key={sampleCost} className="passbook-value-swap">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink-primary">
                    {previewScheme ? t(previewScheme.nameKey) : '—'}
                  </span>
                  {previewCapHit && previewScheme && (
                    <span className="inline-flex items-center rounded-[6px] border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs text-amber-800 tabular-nums">
                      {formatINR(uncappedLoan)} → {formatINR(previewScheme.loanCap)}
                    </span>
                  )}
                </div>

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
              </div>

              <div className="passbook-rule mt-2 pt-4">
                <Link
                  to="/calculator"
                  className="inline-flex min-h-[44px] w-full items-center justify-between rounded-lg border border-paper-border bg-paper-base px-4 text-sm font-medium text-ink-primary transition-colors duration-150 ease-passbook hover:border-brand-600 hover:bg-paper-raised"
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
        </div>
      </section>

      {/* Connected 4-Column Architectural Stats Strip */}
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

      {/* Hover-Bordered Sample Personas Grid (matching reference cell highlight + top-right ↗) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
              {t('landing.tryPersonaTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">{t('landing.tryPersonaSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={resetTour}
            className="tap-target rounded-lg border border-paper-border bg-paper-card px-3.5 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:border-brand-600 hover:text-ink-primary"
          >
            {t('tour.badge')}
          </button>
        </div>

        <div className="hc-surface grid grid-cols-1 overflow-hidden rounded-2xl border border-paper-border bg-paper-card sm:grid-cols-2 lg:grid-cols-4">
          {personas.map((persona, index) => {
            const Icon = PERSONA_ICONS[persona.id as keyof typeof PERSONA_ICONS] ?? Store;
            const idxLabel = String(index + 1).padStart(2, '0');
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => void handleLoadPersona(persona)}
                className={`group relative flex min-h-[188px] flex-col items-start justify-between p-5 text-left transition-colors duration-150 ease-passbook hover:z-10 hover:bg-brand-50/45 ${
                  index > 0 ? 'border-t border-paper-border sm:border-t-0' : ''
                } ${index % 2 === 1 ? 'sm:border-l sm:border-paper-border' : ''} ${
                  index >= 2 ? 'sm:border-t sm:border-paper-border lg:border-t-0' : ''
                } ${index > 0 ? 'lg:border-l lg:border-paper-border' : ''}`}
              >
                {/* Hover full-cell teal border overlay */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 border border-transparent transition-colors duration-150 ease-passbook group-hover:border-brand-600"
                />

                <div className="flex w-full items-start justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-paper-border bg-paper-base text-ink-secondary transition-colors duration-150 ease-passbook group-hover:border-brand-200 group-hover:text-brand-700">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-ink-muted tabular-nums">{idxLabel}</span>
                    <ArrowUpRight
                      className="h-4 w-4 text-brand-700 opacity-0 transition-opacity duration-150 ease-passbook group-hover:opacity-100"
                      strokeWidth={1.75}
                    />
                  </div>
                </div>

                <div className="mt-5 w-full space-y-1.5">
                  <div className="text-base font-medium text-ink-primary">
                    {t(persona.nameKey)}
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {t(persona.roleKey)}
                  </p>
                  <div className="pt-2">
                    <span className="inline-flex items-center rounded-[6px] border border-paper-border bg-paper-base px-2 py-0.5 text-xs font-medium text-ink-secondary">
                      {t(persona.expectedSchemeKey)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3 Calm Trust Notes */}
      <section className="grid grid-cols-1 gap-8 border-t border-paper-border pt-10 md:grid-cols-3">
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

      {/* Compact Sticky Split-Column FAQ */}
      <section className="border-t border-paper-border pt-12">
        <FaqAccordion
          items={topFaqItems}
          title={t('landing.faqTitle')}
          subtitle={t('landing.faqSubtitle')}
          footerSlot={
            <Link
              to="/learn"
              className="tap-target inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 underline decoration-brand-200 underline-offset-4 transition-colors duration-150 ease-passbook hover:text-brand-800"
            >
              <span>{t('landing.faqSeeAll')}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          }
        />
      </section>
    </div>
  );
}
