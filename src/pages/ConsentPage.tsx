import { useState } from 'react';
import { ArrowRight, CheckCircle2, MessageSquare, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { ConsentScopes } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { ReadAloudButton } from '../components/common/ReadAloudButton';

export function ConsentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const consent = useAppStore((s) => s.consent);
  const saveConsent = useAppStore((s) => s.saveConsent);
  const showToast = useAppStore((s) => s.showToast);

  const [draft, setDraft] = useState<ConsentScopes>({ ...consent.scopes });

  const toggle = (key: keyof ConsentScopes) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (target: '/start' | '/chat') => {
    await saveConsent(draft);
    showToast(t('consent.receiptTitle') + ' ✓');
    navigate(target);
  };

  const items: Array<{
    key: keyof ConsentScopes;
    title: string;
    desc: string;
    skipEffect: string;
  }> = [
    {
      key: 'income',
      title: t('consent.incomeTitle'),
      desc: t('consent.incomeDesc'),
      skipEffect: t('consent.incomeSkipEffect'),
    },
    {
      key: 'category',
      title: t('consent.categoryTitle'),
      desc: t('consent.categoryDesc'),
      skipEffect: t('consent.categorySkipEffect'),
    },
    {
      key: 'location',
      title: t('consent.locationTitle'),
      desc: t('consent.locationDesc'),
      skipEffect: t('consent.locationSkipEffect'),
    },
    {
      key: 'education',
      title: t('consent.educationTitle'),
      desc: t('consent.educationDesc'),
      skipEffect: t('consent.educationSkipEffect'),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t('consent.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t('consent.subtitle')}</p>
        </div>
        <ReadAloudButton text={`${t('consent.title')}. ${t('consent.plainSummary')}`} />
      </div>

      {/* Plain-language on-device notice */}
      <div className="hc-surface rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-brand-700" />
          <p className="text-sm leading-relaxed text-brand-900">{t('consent.plainSummary')}</p>
        </div>
      </div>

      {/* Individual scope toggles */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('consent.togglesTitle')}</h2>
        {items.map((item) => {
          const enabled = draft[item.key];
          return (
            <div
              key={item.key}
              className="hc-surface rounded-2xl border border-surface-border bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-base font-bold text-slate-900">{item.title}</div>
                  <p className="text-sm text-slate-600">{item.desc}</p>
                  <p
                    className={`text-xs font-medium ${
                      enabled ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {enabled ? `✓ ${t('consent.scopeOn')}` : item.skipEffect}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={item.title}
                  onClick={() => toggle(item.key)}
                  className={`tap-target relative inline-flex h-11 w-20 shrink-0 items-center rounded-full border-2 px-1 transition ${
                    enabled
                      ? 'border-brand-600 bg-brand-600 justify-end'
                      : 'border-slate-300 bg-slate-200 justify-start'
                  }`}
                >
                  <span className="h-7 w-7 rounded-full bg-white shadow" />
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleSave('/start')}
          className="tap-target inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-600 px-6 py-3.5 text-sm font-bold text-white shadow hover:bg-brand-700"
        >
          <span>{t('consent.saveAndContinue')}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void handleSave('/chat')}
          className="tap-target inline-flex items-center justify-center gap-2 rounded-2xl border border-brand-200 bg-white px-5 py-3.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
        >
          <MessageSquare className="h-4 w-4" />
          <span>{t('consent.saveAndChat')}</span>
        </button>
      </div>

      {/* Consent receipt */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">{t('consent.receiptTitle')}</h2>
        </div>
        {consent.receiptId ? (
          <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">{t('consent.receiptId')}</dt>
              <dd className="font-mono font-bold text-slate-900">{consent.receiptId}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t('consent.receiptTime')}</dt>
              <dd className="font-medium text-slate-800">
                {consent.acceptedAt ? new Date(consent.acceptedAt).toLocaleString() : ''}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500 mb-1">
                {t('consent.receiptScopes')}
              </dt>
              <dd className="flex flex-wrap gap-2">
                {(Object.keys(consent.scopes) as Array<keyof ConsentScopes>).map((scope) => (
                  <span
                    key={scope}
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      consent.scopes[scope]
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {scope}: {consent.scopes[scope] ? t('consent.scopeOn') : t('consent.scopeOff')}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm text-slate-500">{t('consent.receiptNone')}</p>
        )}
      </section>
    </div>
  );
}
