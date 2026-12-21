import { useState } from 'react';
import { ArrowRight, RotateCcw, Send, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { INDIAN_STATES_DISTRICTS } from '../config';
import { formatINR, parseNumericInput } from '../engine/format';
import { recommendScheme } from '../engine/recommend';
import type { Category, ProjectType, Purpose } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { ReadAloudButton } from '../components/common/ReadAloudButton';
import { VoiceInputButton } from '../components/common/VoiceInputButton';

type ChatStep =
  | 'purpose'
  | 'projectType'
  | 'eduCourse'
  | 'eduInstitution'
  | 'cost'
  | 'margin'
  | 'income'
  | 'category'
  | 'district'
  | 'done';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

const SAMPLE_DISTRICTS = [
  { state: 'Maharashtra', ...INDIAN_STATES_DISTRICTS.Maharashtra[0] },
  { state: 'Odisha', ...INDIAN_STATES_DISTRICTS.Odisha[0] },
  { state: 'Uttar Pradesh', ...INDIAN_STATES_DISTRICTS['Uttar Pradesh'][0] },
  { state: 'Karnataka', ...INDIAN_STATES_DISTRICTS.Karnataka[0] },
  { state: 'Rajasthan', ...INDIAN_STATES_DISTRICTS.Rajasthan[0] },
  { state: 'Madhya Pradesh', ...INDIAN_STATES_DISTRICTS['Madhya Pradesh'][0] },
];

export function ChatPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const consent = useAppStore((s) => s.consent);
  const appendAudit = useAppStore((s) => s.appendAudit);

  const [step, setStep] = useState<ChatStep>('purpose');
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'm0', sender: 'bot', text: t('chat.bot.welcome') },
  ]);

  const pushExchange = (userText: string, botText: string, nextStep: ChatStep) => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: userText },
      { id: `b-${Date.now() + 1}`, sender: 'bot', text: botText },
    ]);
    setStep(nextStep);
    setInputValue('');
  };

  const handlePurpose = (purpose: Purpose, label: string) => {
    updateProfile({ purpose });
    if (purpose === 'business') {
      pushExchange(label, t('chat.bot.askProjectType'), 'projectType');
    } else {
      pushExchange(label, t('chat.bot.askEduCourse'), 'eduCourse');
    }
  };

  const handleProjectType = (projectType: ProjectType) => {
    updateProfile({ projectType });
    pushExchange(t(`projectTypes.${projectType}`), t('chat.bot.askCost'), 'cost');
  };

  const handleCategory = (cat: Category, label: string) => {
    updateProfile({ category: cat });
    pushExchange(label, t('chat.bot.askDistrict'), 'district');
  };

  const handleDistrict = async (item: (typeof SAMPLE_DISTRICTS)[number]) => {
    const nextProfile = {
      ...useAppStore.getState().profile,
      state: item.state,
      district: item.district,
      pinCode: item.pinCode,
      lat: item.lat,
      lng: item.lng,
    };
    updateProfile({
      state: item.state,
      district: item.district,
      pinCode: item.pinCode,
      lat: item.lat,
      lng: item.lng,
    });
    const rec = recommendScheme(nextProfile, config, schemes, consent.scopes);
    const outcomeLabel =
      rec.scheme && rec.outcome !== 'ineligible'
        ? t(rec.scheme.nameKey)
        : rec.outcome === 'ineligible'
          ? t('result.outcomeIneligible')
          : t('result.outcomeNotCovered');

    await appendAudit(
      'recommendation_generated',
      `Chat flow completed → ${rec.outcome}`,
      `cost:${formatINR(nextProfile.projectCost ?? 0)}, income:${formatINR(nextProfile.annualFamilyIncome ?? 0)}`,
      `outcome:${rec.outcome}, loan:${formatINR(rec.loanAmount)}`,
    );

    pushExchange(
      `${item.district}, ${item.state}`,
      t('chat.bot.done', { outcome: outcomeLabel }),
      'done',
    );
  };

  const handleTextSubmit = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    if (step === 'eduCourse') {
      updateProfile({ educationCourse: trimmed });
      pushExchange(trimmed, t('chat.bot.askEduInstitution'), 'eduInstitution');
      return;
    }

    if (step === 'eduInstitution') {
      updateProfile({ educationInstitution: trimmed });
      pushExchange(trimmed, t('chat.bot.askEduCost'), 'cost');
      return;
    }

    const num = parseNumericInput(trimmed);
    if (num === undefined) return;

    if (step === 'cost') {
      updateProfile({ projectCost: num });
      pushExchange(formatINR(num), t('chat.bot.askMargin'), 'margin');
    } else if (step === 'margin') {
      updateProfile({ marginMoney: num });
      pushExchange(
        formatINR(num),
        t('chat.bot.askIncome', { limit: formatINR(config.incomeLimitAnnual) }),
        'income',
      );
    } else if (step === 'income') {
      updateProfile({ annualFamilyIncome: num });
      pushExchange(formatINR(num), t('chat.bot.askCategory'), 'category');
    }
  };

  const handleRestart = () => {
    setStep('purpose');
    setInputValue('');
    setMessages([{ id: `m0-${Date.now()}`, sender: 'bot', text: t('chat.bot.welcome') }]);
  };

  const needsTextInput = ['eduCourse', 'eduInstitution', 'cost', 'margin', 'income'].includes(step);
  const isNumericInput = ['cost', 'margin', 'income'].includes(step);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('chat.title')}</h1>
          <p className="text-xs text-slate-600 sm:text-sm">{t('chat.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRestart}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-surface-muted"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t('chat.restart')}</span>
          </button>
          <Link
            to="/start"
            className="tap-target inline-flex items-center rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700"
          >
            {t('chat.openWizard')}
          </Link>
        </div>
      </div>

      {/* Chat stream */}
      <div className="hc-surface flex flex-col rounded-3xl border border-surface-border bg-[#EFEAE2] shadow-sm overflow-hidden">
        <div className="flex items-center justify-between bg-brand-700 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-saffron-200" />
            <div>
              <div className="text-sm font-bold">{t('app.name')}</div>
              <div className="text-[11px] text-brand-100">{t('app.onDeviceBadge')}</div>
            </div>
          </div>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">
            Rule-based
          </span>
        </div>

        <div className="flex-1 space-y-3 p-4 min-h-[360px] max-h-[520px] overflow-y-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-emerald-100 text-slate-900 rounded-tr-sm'
                    : 'bg-white text-slate-900 rounded-tl-sm'
                }`}
              >
                <p className="leading-relaxed">{msg.text}</p>
                {msg.sender === 'bot' && (
                  <div className="mt-1.5 flex justify-end">
                    <ReadAloudButton text={msg.text} compact className="min-h-[32px] min-w-[32px] px-2 py-1" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Quick reply chips / composer */}
        <div className="hc-surface border-t border-surface-border bg-white p-3 space-y-2.5">
          {step === 'purpose' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handlePurpose('business', t('wizard.purposeBusiness'))}
                className="tap-target rounded-full border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100"
              >
                {t('wizard.purposeBusiness')}
              </button>
              <button
                type="button"
                onClick={() => handlePurpose('education', t('wizard.purposeEducation'))}
                className="tap-target rounded-full border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                {t('wizard.purposeEducation')}
              </button>
            </div>
          )}

          {step === 'projectType' && (
            <div className="flex flex-wrap gap-2">
              {(
                [
                  'food_stall',
                  'tailoring',
                  'dairy',
                  'kirana',
                  'e_rickshaw',
                  'repair',
                  'farming_allied',
                  'other',
                ] as ProjectType[]
              ).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => handleProjectType(pt)}
                  className="tap-target rounded-full border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                >
                  {t(`projectTypes.${pt}`)}
                </button>
              ))}
            </div>
          )}

          {step === 'category' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCategory('SC', t('wizard.categorySc'))}
                className="tap-target rounded-full border border-brand-300 bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-800"
              >
                {t('wizard.categorySc')}
              </button>
              <button
                type="button"
                onClick={() => handleCategory('other', t('wizard.categoryOther'))}
                className="tap-target rounded-full border border-surface-border bg-surface-base px-4 py-2 text-xs font-semibold text-slate-800"
              >
                {t('wizard.categoryOther')}
              </button>
              <button
                type="button"
                onClick={() => handleCategory('undisclosed', t('wizard.categoryUndisclosed'))}
                className="tap-target rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800"
              >
                {t('wizard.categoryUndisclosed')}
              </button>
            </div>
          )}

          {step === 'district' && (
            <div className="flex flex-wrap gap-2">
              {SAMPLE_DISTRICTS.map((item) => (
                <button
                  key={item.district}
                  type="button"
                  onClick={() => void handleDistrict(item)}
                  className="tap-target rounded-full border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                >
                  {item.district}
                </button>
              ))}
            </div>
          )}

          {needsTextInput && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTextSubmit();
              }}
              className="flex items-center gap-2"
            >
              <input
                type={isNumericInput ? 'number' : 'text'}
                inputMode={isNumericInput ? 'numeric' : 'text'}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t('chat.typeNumberPlaceholder')}
                className="tap-target flex-1 rounded-xl border border-surface-border px-4 py-2.5 text-sm font-medium"
              />
              <VoiceInputButton
                mode={isNumericInput ? 'number' : 'text'}
                onValue={(val) => setInputValue(val)}
              />
              <button
                type="submit"
                aria-label={t('chat.send')}
                className="tap-target inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-2.5 text-white hover:bg-brand-700"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}

          {step === 'cost' && (
            <div className="flex flex-wrap gap-1.5">
              {(profile.purpose === 'education' ? [250000, 420000, 800000] : [100000, 140000, 650000]).map(
                (val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      updateProfile({ projectCost: val });
                      pushExchange(formatINR(val), t('chat.bot.askMargin'), 'margin');
                    }}
                    className="rounded-lg border border-surface-border bg-surface-base px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-brand-50"
                  >
                    {formatINR(val)}
                  </button>
                ),
              )}
            </div>
          )}

          {step === 'done' && (
            <button
              type="button"
              onClick={() => navigate('/result')}
              className="tap-target flex w-full items-center justify-center gap-2 rounded-xl bg-saffron-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-saffron-200"
            >
              <span>{t('chat.viewResult')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
