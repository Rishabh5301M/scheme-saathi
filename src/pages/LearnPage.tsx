import { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import faqData from '../data/faq.json';
import glossaryData from '../data/glossary.json';
import type { FaqItem, GlossaryItem } from '../engine/types';
import { ReadAloudButton } from '../components/common/ReadAloudButton';

const glossaryItems = glossaryData as GlossaryItem[];
const faqItems = faqData as FaqItem[];

export function LearnPage() {
  const { t } = useTranslation();
  const [openGlossary, setOpenGlossary] = useState<string | null>(glossaryItems[0]?.id ?? null);
  const [query, setQuery] = useState('');

  const filteredFaq = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqItems;
    return faqItems.filter((item) => {
      const text = `${t(item.questionKey)} ${t(item.answerKey)} ${item.keywords.join(' ')}`.toLowerCase();
      return text.includes(q);
    });
  }, [query, t]);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('learn.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('learn.subtitle')}</p>
      </div>

      {/* Tap-to-explain Glossary */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">{t('learn.glossaryTitle')}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {glossaryItems.map((item) => {
            const expanded = openGlossary === item.id;
            const spoken = `${t(item.termKey)}. ${t(item.detailKey)} ${t('learn.exampleLabel')} ${t(item.exampleKey)}`;
            return (
              <div
                key={item.id}
                className="hc-surface rounded-2xl border border-surface-border bg-white shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenGlossary(expanded ? null : item.id)}
                  className="tap-target flex w-full items-center justify-between gap-3 p-4 text-left"
                >
                  <div>
                    <div className="text-base font-bold text-brand-800">{t(item.termKey)}</div>
                    <div className="text-xs text-slate-600">{t(item.shortKey)}</div>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>
                {expanded && (
                  <div className="border-t border-surface-border bg-surface-base p-4 space-y-2 text-sm">
                    <p className="text-slate-800 leading-relaxed">{t(item.detailKey)}</p>
                    <p className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-900">
                      <strong>{t('learn.exampleLabel')}</strong> {t(item.exampleKey)}
                    </p>
                    <ReadAloudButton text={spoken} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Searchable rule-based FAQ */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">{t('learn.faqTitle')}</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('learn.faqSearchPlaceholder')}
            className="tap-target w-full rounded-xl border border-surface-border bg-white pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        {filteredFaq.length === 0 ? (
          <p className="text-sm text-slate-500">{t('learn.noFaqMatches')}</p>
        ) : (
          <div className="space-y-2.5">
            {filteredFaq.map((item) => (
              <details
                key={item.id}
                className="hc-surface group rounded-2xl border border-surface-border bg-white p-4 shadow-sm"
              >
                <summary className="cursor-pointer text-sm font-bold text-slate-900 list-none flex items-center justify-between gap-2">
                  <span>{t(item.questionKey)}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 group-open:rotate-180 transition" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {t(item.answerKey)}
                </p>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
