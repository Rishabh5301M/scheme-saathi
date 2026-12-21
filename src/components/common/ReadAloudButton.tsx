import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';

interface ReadAloudButtonProps {
  text: string;
  compact?: boolean;
  className?: string;
}

const LANG_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
} as const;

export function ReadAloudButton({ text, compact = false, className = '' }: ReadAloudButtonProps) {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const showToast = useAppStore((s) => s.showToast);
  const [speaking, setSpeaking] = useState(false);

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (supported && speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported, speaking]);

  const handleToggle = () => {
    if (!supported) {
      showToast(t('voice.ttsNotSupported'));
      return;
    }

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = LANG_MAP[language];
    utterance.lang = targetLang;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) => v.lang.toLowerCase().startsWith(language));
    if (matched) {
      utterance.voice = matched;
    }

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? t('voice.stopReading') : t('voice.readAloud')}
      title={speaking ? t('voice.stopReading') : t('voice.readAloud')}
      className={`tap-target inline-flex items-center justify-center gap-2 rounded-lg border border-paper-border bg-paper-card px-3 text-sm font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:bg-paper-raised hover:text-ink-primary ${className}`}
    >
      {speaking ? (
        <Square className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      ) : (
        <Volume2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      )}
      {!compact && <span>{speaking ? t('voice.stopReading') : t('voice.readAloud')}</span>}
    </button>
  );
}
