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
      className="inline-flex items-center rounded-xl border border-surface-border bg-white p-0.5"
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
            className={`rounded-lg font-semibold transition ${
              size === 'lg' ? 'tap-target px-4 py-2 text-base' : 'min-h-[36px] px-2.5 py-1 text-xs'
            } ${
              active
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-surface-muted'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
