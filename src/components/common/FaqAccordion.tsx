import { useState, type ReactNode } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { FaqItem } from '../../engine/types';

interface FaqAccordionProps {
  items: FaqItem[];
  title: string;
  subtitle: string;
  showSearch?: boolean;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  emptyText?: string;
  footerSlot?: ReactNode;
}

export function FaqAccordion({
  items,
  title,
  subtitle,
  showSearch = false,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = '',
  emptyText = '',
  footerSlot,
}: FaqAccordionProps) {
  const { t } = useTranslation();
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Sticky left column */}
      <div className="space-y-4 lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        <h2 className="text-2xl font-semibold leading-[1.12] tracking-[-0.02em] text-ink-primary sm:text-4xl">
          {title}
        </h2>
        <p className="text-sm leading-relaxed text-ink-secondary">{subtitle}</p>

        {showSearch && onSearchChange && (
          <div className="relative pt-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-[calc(50%+2px)] h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="tap-target w-full rounded-lg border border-paper-border bg-paper-card py-2.5 pl-10 pr-4 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150 ease-passbook hover:border-paper-rule focus:border-brand-600"
            />
          </div>
        )}

        {footerSlot && <div className="pt-2">{footerSlot}</div>}
      </div>

      {/* Scrolling right accordion column */}
      <div className="lg:col-span-8">
        {items.length === 0 ? (
          <div className="hc-surface rounded-xl border border-paper-border bg-paper-card p-6 text-sm text-ink-secondary">
            {emptyText}
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className={`hc-surface rounded-xl border transition-colors duration-150 ease-passbook ${
                    isOpen
                      ? 'border-brand-600 bg-brand-50/75'
                      : 'border-paper-border bg-paper-card hover:border-paper-rule'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="tap-target flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span
                      className={`text-sm font-medium leading-snug sm:text-base ${
                        isOpen ? 'text-brand-800' : 'text-ink-primary'
                      }`}
                    >
                      {t(item.questionKey)}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors duration-150 ease-passbook ${
                        isOpen
                          ? 'border-brand-600/30 bg-brand-600 text-white'
                          : 'border-paper-border bg-paper-base text-ink-muted'
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      ) : (
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                    </span>
                  </button>

                  <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                    <div className="accordion-inner">
                      <p className="px-5 pb-5 pt-0 text-sm leading-relaxed text-ink-secondary">
                        {t(item.answerKey)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
