import type { LanguageCode } from '../../engine/types';
import { useAppStore } from '../../store/useAppStore';

const LANGUAGES: Array<{ code: LanguageCode; label: string; aria: string }> = [
  { code: 'en', label: 'EN', aria: 'English' },
  { code: 'hi', label: 'हिं', aria: 'हिन्दी (Hindi)' },
  { code: 'mr', label: 'मरा', aria: 'मराठी (Marathi)' },
];

export function LanguageSwitcher({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="hc-surface inline-flex items-center rounded-lg border border-paper-border bg-paper-raised p-0.5"
    >
      {LANGUAGES.map((item) => {
        const active = language === item.code;
        return (
          <button
            key={item.code}
            type="button"
            aria-pressed={active}
            aria-label={item.aria}
            onClick={() => setLanguage(item.code)}
            className={`inline-flex items-center justify-center rounded-[6px] font-medium transition-colors duration-150 ease-passbook ${
              size === 'lg'
                ? 'min-h-[44px] min-w-[48px] px-3.5 text-sm'
                : 'min-h-[40px] min-w-[38px] px-2 text-xs sm:min-h-[44px] sm:min-w-[44px]'
            } ${
              active
                ? 'bg-brand-600 text-white'
                : 'text-ink-secondary hover:text-ink-primary hover:bg-paper-card'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
