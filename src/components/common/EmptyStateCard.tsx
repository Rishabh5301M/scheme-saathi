import { ArrowRight, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import personasData from '../../data/personas.json';
import type { Persona } from '../../engine/types';
import { useAppStore } from '../../store/useAppStore';

const personas = personasData as Persona[];

interface EmptyStateCardProps {
  title: string;
  body: string;
  redirectAfterSample?: string;
}

export function EmptyStateCard({
  title,
  body,
  redirectAfterSample,
}: EmptyStateCardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const loadPersonaProfile = useAppStore((s) => s.loadPersonaProfile);
  const showToast = useAppStore((s) => s.showToast);

  const handleLoadSample = async () => {
    const sample = personas[0];
    if (!sample) return;
    await loadPersonaProfile(sample.profile, t(sample.nameKey));
    showToast(t('emptyState.sampleLoaded'));
    if (redirectAfterSample) {
      navigate(redirectAfterSample);
    }
  };

  return (
    <div className="hc-surface bento-white space-y-4 rounded-[22px] border p-6 text-center sm:p-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-200 bg-brand-50 text-brand-700">
        <Sparkles className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-lg font-semibold text-ink-primary">{title}</h2>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-ink-secondary">{body}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => void handleLoadSample()}
          className="tap-target inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          <span>{t('emptyState.loadSample')}</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
        <Link
          to="/start"
          className="tap-target inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-card px-5 text-sm font-medium text-ink-primary transition-colors hover:border-brand-600 hover:bg-paper-raised"
        >
          <span>{t('landing.startForm')}</span>
        </Link>
      </div>
    </div>
  );
}
