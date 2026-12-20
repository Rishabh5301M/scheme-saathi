import { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { parseSpokenIndianNumber } from '../../engine/format';
import { useAppStore } from '../../store/useAppStore';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface VoiceInputButtonProps {
  mode: 'number' | 'text';
  onValue: (value: string) => void;
  onNumber?: (num: number) => void;
  className?: string;
}

const LANG_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
} as const;

export function VoiceInputButton({
  mode,
  onValue,
  onNumber,
  className = '',
}: VoiceInputButtonProps) {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const showToast = useAppStore((s) => s.showToast);
  const [listening, setListening] = useState(false);

  const handleListen = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showToast(t('voice.notSupported'));
      return;
    }

    const recognition = new Ctor();
    recognition.lang = LANG_MAP[language];
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim() ?? '';
      if (!transcript) return;

      showToast(t('voice.heard', { text: transcript }));
      if (mode === 'number') {
        const parsed = parseSpokenIndianNumber(transcript);
        if (parsed !== undefined) {
          onValue(String(parsed));
          onNumber?.(parsed);
        } else {
          onValue(transcript);
        }
      } else {
        onValue(transcript);
      }
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      showToast(t('voice.notSupported'));
    }
  };

  return (
    <button
      type="button"
      onClick={handleListen}
      aria-label={listening ? t('voice.listening') : t('voice.voiceInput')}
      title={listening ? t('voice.listening') : t('voice.voiceInput')}
      className={`tap-target inline-flex items-center justify-center rounded-xl border px-3 py-2 text-sm font-medium transition ${
        listening
          ? 'border-rose-400 bg-rose-50 text-rose-700 animate-pulse'
          : 'border-surface-border bg-white text-slate-700 hover:bg-surface-muted'
      } ${className}`}
    >
      {listening ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0" />}
    </button>
  );
}
