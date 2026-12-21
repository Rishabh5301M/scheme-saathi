import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import faqData from '../data/faq.json';
import glossaryData from '../data/glossary.json';
import type { FaqItem, GlossaryItem } from '../engine/types';
import { FaqAccordion } from '../components/common/FaqAccordion';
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
      const text =
        `${t(item.questionKey)} ${t(item.answerKey)} ${item.keywords.join(' ')}`.toLowerCase();
      return text.includes(q);
    });
  }, [query, t]);

  return (
    <div className="space-y-12">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
          {t('learn.title')}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">{t('learn.subtitle')}</p>
      </div>

      {/* Tap-to-explain Glossary */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-ink-primary">{t('learn.glossaryTitle')}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {glossaryItems.map((item) => {
            const expanded = openGlossary === item.id;
            const spoken = `${t(item.termKey)}. ${t(item.detailKey)} ${t('learn.exampleLabel')} ${t(item.exampleKey)}`;
            return (
              <div
                key={item.id}
                className={`hc-surface overflow-hidden rounded-xl border transition-colors duration-150 ease-passbook ${
                  expanded
                    ? 'border-brand-600 bg-paper-card'
                    : 'border-paper-border bg-paper-card hover:border-paper-rule'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenGlossary(expanded ? null : item.id)}
                  className="tap-target flex w-full items-center justify-between gap-3 p-4 text-left"
                >
                  <div>
                    <div className="text-base font-medium text-ink-primary">{t(item.termKey)}</div>
                    <div className="text-xs text-ink-secondary">{t(item.shortKey)}</div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ease-passbook ${
                      expanded ? 'rotate-180 text-brand-700' : ''
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
                <div className="accordion-panel" data-open={expanded ? 'true' : 'false'}>
                  <div className="accordion-inner">
                    <div className="space-y-3 border-t border-dashed border-paper-rule bg-paper-base/60 p-4 text-sm">
                      <p className="leading-relaxed text-ink-primary">{t(item.detailKey)}</p>
                      <p className="rounded-lg border border-paper-border bg-paper-card px-3 py-2 text-xs text-ink-secondary">
                        <span className="font-medium text-ink-primary">
                          {t('learn.exampleLabel')}
                        </span>{' '}
                        {t(item.exampleKey)}
                      </p>
                      <ReadAloudButton text={spoken} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sticky Split-Column FAQ */}
      <section className="border-t border-paper-border pt-12">
        <FaqAccordion
          items={filteredFaq}
          title={t('learn.faqTitle')}
          subtitle={t('landing.faqSubtitle')}
          showSearch
          searchQuery={query}
          onSearchChange={setQuery}
          searchPlaceholder={t('learn.faqSearchPlaceholder')}
          emptyText={t('learn.noFaqMatches')}
        />
      </section>
    </div>
  );
}
