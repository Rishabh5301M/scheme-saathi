import { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type HintTermKey =
  | 'moratorium'
  | 'marginMoney'
  | 'reducingBalance'
  | 'npa'
  | 'sca';

interface HintPopoverProps {
  termKey: HintTermKey;
  label?: string;
}

export function HintPopover({ termKey, label }: HintPopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const title = label ?? t(`hints.${termKey}.title`);
  const body = t(`hints.${termKey}.body`);

  return (
    <span ref={wrapperRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={t('hints.ariaExplain', { term: title })}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
      </button>

      {open && (
        <span
          id={popoverId}
          role="dialog"
          aria-label={title}
          className="hc-surface fixed inset-x-4 bottom-24 z-50 rounded-xl border border-brand-200 bg-paper-card p-3.5 text-left text-xs shadow-[0_14px_34px_rgba(31,27,22,0.16)] sm:absolute sm:inset-x-auto sm:bottom-full sm:left-1/2 sm:mb-2 sm:w-64 sm:-translate-x-1/2"
        >
          <span className="flex items-start justify-between gap-2">
            <span className="font-semibold text-ink-primary">{title}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('app.close')}
              className="rounded p-0.5 text-ink-muted hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </span>
          <span className="mt-1 block leading-relaxed text-ink-secondary">{body}</span>
        </span>
      )}
    </span>
  );
}
