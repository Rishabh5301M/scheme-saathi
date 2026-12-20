import { useState } from 'react';
import { Compass, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';

export function GuidedTour() {
  const { t } = useTranslation();
  const tourCompleted = useAppStore((s) => s.tourCompleted);
  const completeTour = useAppStore((s) => s.completeTour);
  const [step, setStep] = useState(0);

  if (tourCompleted) return null;

  const slides = [
    { title: t('tour.s1Title'), body: t('tour.s1Body') },
    { title: t('tour.s2Title'), body: t('tour.s2Body') },
    { title: t('tour.s3Title'), body: t('tour.s3Body') },
    { title: t('tour.s4Title'), body: t('tour.s4Body') },
  ];

  const current = slides[step];
  const isLast = step === slides.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-tour-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
    >
      <div className="hc-surface w-full max-w-md rounded-2xl border border-surface-border bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <Compass className="h-3.5 w-3.5" />
            {t('tour.badge')}
          </span>
          <button
            type="button"
            onClick={completeTour}
            aria-label={t('tour.skip')}
            className="tap-target inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-surface-muted hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-1 text-xs font-medium text-slate-500">
          {t('tour.stepCount', { current: step + 1, total: slides.length })}
        </p>
        <h2 id="guided-tour-title" className="mb-2 text-xl font-bold text-slate-900">
          {current.title}
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-slate-600">{current.body}</p>

        <div className="mb-5 flex gap-1.5">
          {slides.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 flex-1 rounded-full transition ${
                idx <= step ? 'bg-brand-600' : 'bg-surface-muted'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={completeTour}
            className="tap-target rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-surface-muted"
          >
            {t('tour.skip')}
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="tap-target rounded-xl border border-surface-border px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-surface-muted"
              >
                {t('tour.prev')}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  completeTour();
                } else {
                  setStep((s) => s + 1);
                }
              }}
              className="tap-target rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              {isLast ? t('tour.finish') : t('tour.next')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
