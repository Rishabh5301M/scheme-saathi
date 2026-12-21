import { ArrowLeft, Calculator, Compass, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-2xl py-8">
      <section className="hc-surface bento-aurora space-y-5 rounded-[24px] border p-8 text-center">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-200 bg-paper-card text-brand-700 shadow-sm">
          <Compass className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-medium tracking-widest text-brand-700 uppercase">
            404
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
            {t('notFound.title')}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-secondary">
            {t('notFound.body')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="tap-target inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
          >
            <Home className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('notFound.goHome')}</span>
          </Link>
          <Link
            to="/start"
            className="tap-target inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-card px-5 text-sm font-medium text-ink-primary transition-colors hover:border-brand-600 hover:bg-paper-raised"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('notFound.checkEligibility')}</span>
          </Link>
          <Link
            to="/calculator"
            className="tap-target inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-card px-5 text-sm font-medium text-ink-primary transition-colors hover:border-brand-600 hover:bg-paper-raised"
          >
            <Calculator className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('notFound.openCalculator')}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
