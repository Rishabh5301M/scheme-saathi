import {
  ArrowRight,
  GraduationCap,
  MapPin,
  MessageSquare,
  Scissors,
  ShieldCheck,
  Sparkles,
  Store,
  Utensils,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import personasData from '../data/personas.json';
import { formatINR } from '../engine/format';
import type { Persona } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { ReadAloudButton } from '../components/common/ReadAloudButton';

const personas = personasData as Persona[];

const PERSONA_ICONS = {
  persona_street_vendor: Utensils,
  persona_tailor: Scissors,
  persona_student: GraduationCap,
  persona_over_income: Store,
} as const;

const BADGE_STYLES = {
  teal: 'border-brand-200 bg-brand-50 text-brand-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  indigo: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  rose: 'border-rose-200 bg-rose-50 text-rose-800',
} as const;

export function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const loadPersonaProfile = useAppStore((s) => s.loadPersonaProfile);
  const resetTour = useAppStore((s) => s.resetTour);

  const micro = schemes.find((s) => s.id === 'micro');
  const term = schemes.find((s) => s.id === 'term');

  const handleLoadPersona = async (persona: Persona) => {
    await loadPersonaProfile(persona.profile, t(persona.nameKey));
    navigate('/result');
  };

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="hc-surface relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 p-6 text-white shadow-lg sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-saffron-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {t('landing.eyebrow')}
            </span>
            <ReadAloudButton
              text={`${t('landing.heroTitle')} ${t('landing.heroSubtitle')}`}
              className="border-white/30 bg-white/15 text-white hover:bg-white/25"
            />
          </div>

          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {t('landing.heroTitle')}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-brand-50 sm:text-lg">
            {t('landing.heroSubtitle')}
          </p>

          <div className="pt-1">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-100">
              {t('landing.chooseLang')}
            </p>
            <LanguageSwitcher size="lg" />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/start"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-2xl bg-saffron-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-md transition hover:bg-saffron-200"
            >
              <span>{t('landing.startForm')}</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to="/chat"
              className="tap-target inline-flex items-center justify-center gap-2 rounded-2xl border border-white/40 bg-white/15 px-5 py-3.5 text-base font-semibold text-white backdrop-blur transition hover:bg-white/25"
            >
              <MessageSquare className="h-5 w-5" />
              <span>{t('landing.startChat')}</span>
            </Link>
            <Link
              to="/consent"
              className="tap-target inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-brand-100 underline underline-offset-4 hover:text-white"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{t('landing.startConsentFirst')}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Key Stats */}
      <section aria-label={t('landing.quickStatsTitle')} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
          <div className="text-xs font-medium text-slate-500">{t('landing.statIncome')}</div>
          <div className="mt-1 text-xl font-extrabold text-brand-700 sm:text-2xl">
            {formatINR(config.incomeLimitAnnual)}
          </div>
        </div>
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
          <div className="text-xs font-medium text-slate-500">{t('landing.statMicro')}</div>
          <div className="mt-1 text-xl font-extrabold text-brand-700 sm:text-2xl">
            {formatINR(micro?.loanCap ?? 125000)}
          </div>
        </div>
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
          <div className="text-xs font-medium text-slate-500">{t('landing.statTerm')}</div>
          <div className="mt-1 text-xl font-extrabold text-brand-700 sm:text-2xl">
            {formatINR(term?.loanCap ?? 4500000)}
          </div>
        </div>
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
          <div className="text-xs font-medium text-slate-500">{t('landing.statMargin')}</div>
          <div className="mt-1 text-xl font-extrabold text-brand-700 sm:text-2xl">
            {Math.round(config.minMarginShare * 100)}%
          </div>
        </div>
      </section>

      {/* 1-tap Demo Personas */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {t('landing.tryPersonaTitle')}
            </h2>
            <p className="text-sm text-slate-600">{t('landing.tryPersonaSubtitle')}</p>
          </div>
          <button
            type="button"
            onClick={resetTour}
            className="tap-target rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
          >
            {t('tour.badge')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {personas.map((persona) => {
            const Icon = PERSONA_ICONS[persona.id as keyof typeof PERSONA_ICONS] ?? Store;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => void handleLoadPersona(persona)}
                className="hc-surface group flex flex-col items-start rounded-2xl border border-surface-border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
              >
                <div className="mb-3 flex w-full items-center justify-between gap-2">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      BADGE_STYLES[persona.badgeColor]
                    }`}
                  >
                    {t(persona.expectedSchemeKey)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700">
                  {t(persona.nameKey)}
                </h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-600">
                  {t(persona.roleKey)}
                </p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                  <span>{t('landing.loadPersona')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3 Trust Pillars */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-5">
          <ShieldCheck className="mb-2 h-7 w-7 text-brand-600" />
          <h3 className="text-base font-bold text-slate-900">{t('landing.trust1Title')}</h3>
          <p className="mt-1 text-sm text-slate-600">{t('landing.trust1Body')}</p>
        </div>
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-5">
          <Sparkles className="mb-2 h-7 w-7 text-saffron-600" />
          <h3 className="text-base font-bold text-slate-900">{t('landing.trust2Title')}</h3>
          <p className="mt-1 text-sm text-slate-600">{t('landing.trust2Body')}</p>
        </div>
        <div className="hc-surface rounded-2xl border border-surface-border bg-white p-5">
          <MapPin className="mb-2 h-7 w-7 text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">{t('landing.trust3Title')}</h3>
          <p className="mt-1 text-sm text-slate-600">{t('landing.trust3Body')}</p>
        </div>
      </section>
    </div>
  );
}
