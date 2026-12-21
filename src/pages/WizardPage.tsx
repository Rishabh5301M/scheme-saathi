import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  GraduationCap,
  Info,
  LocateFixed,
  MessageSquare,
  Milk,
  RotateCcw,
  Scissors,
  ShoppingBag,
  Sprout,
  Store,
  Truck,
  Utensils,
  Wrench,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { INDIAN_STATES_DISTRICTS, OFFICIAL_SOURCES, PIN_COORDINATES } from '../config';
import { formatINR, parseNumericInput } from '../engine/format';
import { calculateLoanBreakdown, recommendScheme } from '../engine/recommend';
import { resolveRawScheme } from '../engine/eligibility';
import { reverseFromSavings } from '../engine/emi';
import type { Category, ProjectType } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { VoiceInputButton } from '../components/common/VoiceInputButton';
import { SourceBadge } from '../components/common/SourceBadge';

const PROJECT_TYPES: Array<{ id: ProjectType; icon: typeof Store }> = [
  { id: 'dairy', icon: Milk },
  { id: 'tailoring', icon: Scissors },
  { id: 'kirana', icon: ShoppingBag },
  { id: 'food_stall', icon: Utensils },
  { id: 'e_rickshaw', icon: Truck },
  { id: 'repair', icon: Wrench },
  { id: 'farming_allied', icon: Sprout },
  { id: 'other', icon: Store },
];

const INPUT_CLS =
  'tap-target w-full rounded-lg border border-paper-border bg-paper-card px-4 py-2.5 text-base font-medium text-ink-primary placeholder:text-ink-muted/70 transition-colors duration-150 ease-passbook disabled:bg-paper-raised disabled:text-ink-muted';

const NUMERIC_INPUT_CLS = `${INPUT_CLS} font-mono tabular-nums`;

function formatIndianWords(value: number, lakhLabel: string, croreLabel: string): string {
  const inr = formatINR(value);
  if (value >= 10000000) {
    return `${inr} · ${(value / 10000000).toFixed(2)} ${croreLabel}`;
  }
  if (value >= 100000) {
    return `${inr} · ${(value / 100000).toFixed(2)} ${lakhLabel}`;
  }
  return inr;
}

export function WizardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const wizardStep = useAppStore((s) => s.wizardStep);
  const setWizardStep = useAppStore((s) => s.setWizardStep);
  const consent = useAppStore((s) => s.consent);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const appendAudit = useAppStore((s) => s.appendAudit);
  const resetApplicantProfile = useAppStore((s) => s.resetApplicantProfile);
  const showToast = useAppStore((s) => s.showToast);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [pinDraft, setPinDraft] = useState(profile.pinCode ?? '');
  const [incomeMonthlyMode, setIncomeMonthlyMode] = useState(false);
  const [monthlyDraft, setMonthlyDraft] = useState<string>(() =>
    profile.annualFamilyIncome ? String(Math.round(profile.annualFamilyIncome / 12)) : '',
  );

  const stepLabels = [
    t('wizard.steps.purpose'),
    t('wizard.steps.project'),
    t('wizard.steps.income'),
    t('wizard.steps.location'),
    t('wizard.steps.review'),
  ];

  const lakhUnit = t('wizard.lakhUnit');
  const croreUnit = t('wizard.croreUnit');

  const states = Object.keys(INDIAN_STATES_DISTRICTS);
  const selectedState = profile.state && INDIAN_STATES_DISTRICTS[profile.state] ? profile.state : '';
  const districtOptions = selectedState ? INDIAN_STATES_DISTRICTS[selectedState] : [];

  const savingsCalc =
    profile.savingsOnlyMode && (profile.marginMoney ?? 0) > 0
      ? reverseFromSavings(profile.marginMoney ?? 0, config, schemes)
      : null;

  const liveScheme = resolveRawScheme(profile, config, schemes);
  const liveBreakdown =
    liveScheme && (profile.projectCost ?? 0) > 0
      ? calculateLoanBreakdown(profile.projectCost ?? 0, liveScheme, config, profile.marginMoney)
      : null;

  const translateCategory = (cat?: Category): string => {
    if (cat === 'SC') return t('wizard.categorySc');
    if (cat === 'other') return t('wizard.categoryOther');
    return t('wizard.categoryUndisclosed');
  };

  const validateStep = (step: number): boolean => {
    setErrorMsg(null);
    if (step === 1) {
      if (
        profile.purpose === 'education' &&
        consent.scopes.education &&
        !profile.educationCourse?.trim()
      ) {
        setErrorMsg(t('wizard.valCourseRequired'));
        return false;
      }
      if (!profile.projectCost || profile.projectCost <= 0) {
        setErrorMsg(t('wizard.valCostRequired'));
        return false;
      }
      if (profile.marginMoney !== undefined && profile.marginMoney < 0) {
        setErrorMsg(t('wizard.valMarginNegative'));
        return false;
      }
    }
    if (step === 2 && consent.scopes.income) {
      if (profile.annualFamilyIncome === undefined || profile.annualFamilyIncome <= 0) {
        setErrorMsg(t('wizard.valIncomeRequired'));
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(wizardStep)) return;
    setWizardStep(wizardStep + 1);
  };

  const handleFinish = async () => {
    const rec = recommendScheme(profile, config, schemes, consent.scopes);
    await appendAudit(
      'recommendation_generated',
      `Wizard completed → ${rec.outcome}`,
      `purpose:${profile.purpose}, cost:${formatINR(profile.projectCost ?? 0)}, income:${formatINR(profile.annualFamilyIncome ?? 0)}`,
      `outcome:${rec.outcome}, loan:${formatINR(rec.loanAmount)}`,
    );
    navigate('/result');
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      showToast(t('wizard.locationDenied'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        updateProfile({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
        showToast(
          t('wizard.locationSet', {
            lat: pos.coords.latitude.toFixed(3),
            lng: pos.coords.longitude.toFixed(3),
          }),
        );
      },
      () => {
        setLocating(false);
        showToast(t('wizard.locationDenied'));
      },
      { timeout: 8000 },
    );
  };

  const handleApplyPin = () => {
    const found = PIN_COORDINATES[pinDraft.trim()];
    if (found) {
      updateProfile({
        pinCode: pinDraft.trim(),
        state: found.state,
        district: found.district,
        lat: found.lat,
        lng: found.lng,
      });
      showToast(t('wizard.pinFound', { district: found.district, state: found.state }));
    } else {
      updateProfile({ pinCode: pinDraft.trim() });
      showToast(t('wizard.pinNotFound'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
            {t('wizard.title')}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">{t('wizard.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetApplicantProfile();
              setMonthlyDraft('');
              setPinDraft('');
              setIncomeMonthlyMode(false);
              setErrorMsg(null);
              showToast(t('wizard.newApplicantToast'));
            }}
            className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-paper-border bg-paper-card px-3 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:border-brand-600 hover:bg-paper-raised hover:text-ink-primary"
          >
            <RotateCcw className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} />
            <span>{t('wizard.newApplicantBtn')}</span>
          </button>
          <Link
            to="/chat"
            className="tap-target inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-card px-3.5 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:bg-paper-raised hover:text-ink-primary"
          >
            <MessageSquare className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
            <span>{t('wizard.switchToChat')}</span>
          </Link>
        </div>
      </div>

      {/* Stepped Ledger Progress Rail */}
      <div className="hc-surface bento-indigo rounded-[20px] border p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between text-xs text-ink-secondary">
          <span className="font-mono tabular-nums">
            {t('wizard.stepProgress', { current: wizardStep + 1, total: 5 })}
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <Check className="h-3.5 w-3.5 text-emerald-700" strokeWidth={1.5} />
            <span>{t('wizard.savedNote')}</span>
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {stepLabels.map((label, idx) => {
            const active = idx === wizardStep;
            const completed = idx < wizardStep;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setWizardStep(idx)}
                className="flex min-h-[44px] flex-col items-start text-left"
                aria-current={active ? 'step' : undefined}
                aria-label={`${idx + 1}. ${label}`}
              >
                <div
                  className={`h-1.5 w-full rounded-full transition-colors duration-150 ease-passbook ${
                    active || completed ? 'bg-brand-600' : 'bg-paper-raised'
                  }`}
                />
                <div className="mt-2 flex items-center gap-1.5">
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'font-medium text-brand-700' : 'text-ink-muted'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`hidden truncate text-xs sm:inline ${
                      active ? 'font-medium text-ink-primary' : 'text-ink-muted'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active step ledger card */}
      <section className="hc-surface bento-white space-y-6 rounded-[22px] border p-5 sm:p-8">
        {/* Step 0: Purpose */}
        {wizardStep === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-ink-primary">{t('wizard.purposeQuestion')}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={profile.purpose === 'business'}
                onClick={() => updateProfile({ purpose: 'business' })}
                className={`tap-target flex flex-col items-start rounded-xl border p-5 text-left transition-colors duration-150 ease-passbook ${
                  profile.purpose === 'business'
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-paper-border bg-paper-card hover:bg-paper-base'
                }`}
              >
                <div className="mb-3 flex w-full items-center justify-between">
                  <Briefcase
                    className={`h-[18px] w-[18px] ${
                      profile.purpose === 'business' ? 'text-brand-700' : 'text-ink-muted'
                    }`}
                    strokeWidth={1.5}
                  />
                  {profile.purpose === 'business' && (
                    <Check className="h-4 w-4 text-brand-700" strokeWidth={1.5} />
                  )}
                </div>
                <span className="text-base font-medium text-ink-primary">
                  {t('wizard.purposeBusiness')}
                </span>
                <span className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {t('wizard.purposeBusinessDesc')}
                </span>
              </button>

              <button
                type="button"
                aria-pressed={profile.purpose === 'education'}
                onClick={() => updateProfile({ purpose: 'education' })}
                className={`tap-target flex flex-col items-start rounded-xl border p-5 text-left transition-colors duration-150 ease-passbook ${
                  profile.purpose === 'education'
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-paper-border bg-paper-card hover:bg-paper-base'
                }`}
              >
                <div className="mb-3 flex w-full items-center justify-between">
                  <GraduationCap
                    className={`h-[18px] w-[18px] ${
                      profile.purpose === 'education' ? 'text-brand-700' : 'text-ink-muted'
                    }`}
                    strokeWidth={1.5}
                  />
                  {profile.purpose === 'education' && (
                    <Check className="h-4 w-4 text-brand-700" strokeWidth={1.5} />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-medium text-ink-primary">
                    {t('wizard.purposeEducation')}
                  </span>
                  <SourceBadge
                    source="official"
                    sourceUrl={OFFICIAL_SOURCES.dosjeNsfdc}
                    sourceLabel="DoSJE NSFDC Schemes"
                  />
                </div>
                <span className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {t('wizard.purposeEducationDesc')}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Project & Cost OR Education */}
        {wizardStep === 1 && (
          <div className="space-y-6">
            {profile.purpose === 'business' ? (
              <>
                <div>
                  <label className="mb-2.5 block text-sm font-medium text-ink-primary">
                    {t('wizard.projectTypeLabel')}
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PROJECT_TYPES.map((item) => {
                      const Icon = item.icon;
                      const active = profile.projectType === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateProfile({ projectType: item.id })}
                          className={`tap-target flex flex-col items-center justify-center gap-2 rounded-lg border px-2 py-3 text-xs font-medium transition-colors duration-150 ease-passbook ${
                            active
                              ? 'border-brand-600 bg-brand-50 text-brand-700'
                              : 'border-paper-border bg-paper-card text-ink-secondary hover:bg-paper-base hover:text-ink-primary'
                          }`}
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                          <span className="text-center">{t(`projectTypes.${item.id}`)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reverse savings-only toggle */}
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-paper-border bg-paper-base p-4">
                  <input
                    type="checkbox"
                    checked={Boolean(profile.savingsOnlyMode)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      const updates: Partial<typeof profile> = { savingsOnlyMode: checked };
                      if (checked && (profile.marginMoney ?? 0) > 0) {
                        updates.projectCost = Math.floor(
                          (profile.marginMoney ?? 0) / config.minMarginShare,
                        );
                      }
                      updateProfile(updates);
                    }}
                    className="mt-0.5 h-5 w-5 rounded border-paper-rule text-brand-600 accent-brand-600"
                  />
                  <div>
                    <span className="block text-sm font-medium text-ink-primary">
                      {t('wizard.savingsOnlyToggle')}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-secondary">
                      {t('wizard.savingsOnlyHelp')}
                    </span>
                  </div>
                </label>

                {profile.savingsOnlyMode ? (
                  <div className="space-y-3">
                    <label
                      htmlFor="savings-input"
                      className="block text-sm font-medium text-ink-primary"
                    >
                      {t('wizard.savingsInputLabel')}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="savings-input"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={profile.marginMoney ?? ''}
                        onChange={(e) => {
                          const val = parseNumericInput(e.target.value);
                          const maxCost = val ? Math.floor(val / config.minMarginShare) : undefined;
                          updateProfile({ marginMoney: val, projectCost: maxCost });
                        }}
                        className={NUMERIC_INPUT_CLS}
                        placeholder="e.g. 15,000"
                      />
                      <VoiceInputButton
                        mode="number"
                        onValue={() => {}}
                        onNumber={(num) =>
                          updateProfile({
                            marginMoney: num,
                            projectCost: Math.floor(num / config.minMarginShare),
                          })
                        }
                      />
                    </div>
                    {profile.marginMoney !== undefined && profile.marginMoney > 0 && (
                      <p className="font-mono text-xs text-ink-secondary tabular-nums">
                        {formatIndianWords(profile.marginMoney, lakhUnit, croreUnit)}
                      </p>
                    )}
                    {savingsCalc && (
                      <div className="rounded-lg border border-paper-border border-l-2 border-l-brand-600 bg-paper-base p-4 font-mono text-xs text-ink-primary tabular-nums space-y-1">
                        <p className="font-medium">
                          {t('wizard.computedMaxCost', {
                            cost: formatINR(savingsCalc.maxProjectCost),
                          })}
                        </p>
                        <p className="text-ink-secondary">
                          {t('wizard.computedMaxLoan', {
                            loan: formatINR(savingsCalc.loanAmount),
                          })}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="cost-input"
                        className="block text-sm font-medium text-ink-primary"
                      >
                        {t('wizard.costLabel')}
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          id="cost-input"
                          type="number"
                          min={0}
                          inputMode="numeric"
                          value={profile.projectCost ?? ''}
                          onChange={(e) => {
                            const val = parseNumericInput(e.target.value);
                            updateProfile({ projectCost: val });
                          }}
                          className={NUMERIC_INPUT_CLS}
                          placeholder="e.g. 1,40,000"
                        />
                        <VoiceInputButton
                          mode="number"
                          onValue={() => {}}
                          onNumber={(num) => updateProfile({ projectCost: num })}
                        />
                      </div>

                      {profile.projectCost !== undefined && profile.projectCost > 0 && (
                        <div className="mt-2 space-y-1 border-l-2 border-brand-600 pl-3 font-mono text-xs tabular-nums">
                          <p className="font-medium text-ink-primary">
                            {formatIndianWords(profile.projectCost, lakhUnit, croreUnit)}
                          </p>
                          {liveBreakdown && (
                            <p className="text-ink-secondary">
                              {t('wizard.capLedgerLine', {
                                loan: formatINR(liveBreakdown.loanAmount),
                                margin: formatINR(liveBreakdown.marginRequired),
                              })}
                            </p>
                          )}
                        </div>
                      )}
                      <p className="mt-1.5 text-xs text-ink-muted">{t('wizard.capHintMicro')}</p>
                    </div>

                    <div>
                      <label
                        htmlFor="margin-input"
                        className="block text-sm font-medium text-ink-primary"
                      >
                        {t('wizard.marginLabel')}
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          id="margin-input"
                          type="number"
                          min={0}
                          inputMode="numeric"
                          value={profile.marginMoney ?? ''}
                          onChange={(e) =>
                            updateProfile({ marginMoney: parseNumericInput(e.target.value) })
                          }
                          className={NUMERIC_INPUT_CLS}
                          placeholder="e.g. 15,000"
                        />
                        <VoiceInputButton
                          mode="number"
                          onValue={() => {}}
                          onNumber={(num) => updateProfile({ marginMoney: num })}
                        />
                      </div>
                      {profile.marginMoney !== undefined && profile.marginMoney > 0 && (
                        <p className="mt-1.5 font-mono text-xs text-ink-secondary tabular-nums">
                          {formatIndianWords(profile.marginMoney, lakhUnit, croreUnit)}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-lg border border-paper-border border-l-2 border-l-amber-600 bg-amber-50/60 p-3.5 text-xs leading-relaxed text-amber-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>{t('wizard.eduAssumedBanner')}</span>
                </div>

                <div>
                  <label
                    htmlFor="edu-course"
                    className="block text-sm font-medium text-ink-primary"
                  >
                    {t('wizard.eduCourseLabel')}
                  </label>
                  <input
                    id="edu-course"
                    type="text"
                    value={profile.educationCourse ?? ''}
                    onChange={(e) => updateProfile({ educationCourse: e.target.value })}
                    placeholder={t('wizard.eduCoursePlaceholder')}
                    className={`mt-1.5 ${INPUT_CLS}`}
                  />
                </div>

                <div>
                  <label htmlFor="edu-inst" className="block text-sm font-medium text-ink-primary">
                    {t('wizard.eduInstitutionLabel')}
                  </label>
                  <input
                    id="edu-inst"
                    type="text"
                    value={profile.educationInstitution ?? ''}
                    onChange={(e) => updateProfile({ educationInstitution: e.target.value })}
                    placeholder={t('wizard.eduInstitutionPlaceholder')}
                    className={`mt-1.5 ${INPUT_CLS}`}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edu-cost"
                      className="block text-sm font-medium text-ink-primary"
                    >
                      {t('wizard.costLabel')}
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        id="edu-cost"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={profile.projectCost ?? ''}
                        onChange={(e) =>
                          updateProfile({ projectCost: parseNumericInput(e.target.value) })
                        }
                        className={NUMERIC_INPUT_CLS}
                        placeholder="e.g. 4,20,000"
                      />
                      <VoiceInputButton
                        mode="number"
                        onValue={() => {}}
                        onNumber={(num) => updateProfile({ projectCost: num })}
                      />
                    </div>
                    {profile.projectCost !== undefined && profile.projectCost > 0 && (
                      <p className="mt-1.5 font-mono text-xs text-ink-secondary tabular-nums">
                        {formatIndianWords(profile.projectCost, lakhUnit, croreUnit)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="edu-margin"
                      className="block text-sm font-medium text-ink-primary"
                    >
                      {t('wizard.marginLabel')}
                    </label>
                    <input
                      id="edu-margin"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={profile.marginMoney ?? ''}
                      onChange={(e) =>
                        updateProfile({ marginMoney: parseNumericInput(e.target.value) })
                      }
                      className={`mt-1.5 ${NUMERIC_INPUT_CLS}`}
                      placeholder="e.g. 45,000"
                    />
                    {profile.marginMoney !== undefined && profile.marginMoney > 0 && (
                      <p className="mt-1.5 font-mono text-xs text-ink-secondary tabular-nums">
                        {formatIndianWords(profile.marginMoney, lakhUnit, croreUnit)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="edu-dur"
                      className="block text-sm font-medium text-ink-primary"
                    >
                      {t('wizard.eduDurationLabel')}
                    </label>
                    <input
                      id="edu-dur"
                      type="number"
                      min={6}
                      max={96}
                      value={profile.educationDurationMonths ?? 36}
                      onChange={(e) =>
                        updateProfile({
                          educationDurationMonths: parseNumericInput(e.target.value),
                        })
                      }
                      className={`mt-1.5 ${NUMERIC_INPUT_CLS}`}
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="tap-target flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-paper-border bg-paper-base px-3.5 py-2.5 text-sm font-medium text-ink-primary">
                      <input
                        type="checkbox"
                        checked={Boolean(profile.educationAdmissionConfirmed)}
                        onChange={(e) =>
                          updateProfile({ educationAdmissionConfirmed: e.target.checked })
                        }
                        className="h-4 w-4 rounded accent-brand-600"
                      />
                      <span>{t('wizard.eduAdmissionLabel')}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Income & Category */}
        {wizardStep === 2 && (
          <div className="space-y-5">
            {!consent.scopes.income && (
              <div className="flex items-start gap-2.5 rounded-lg border border-paper-border border-l-2 border-l-amber-600 bg-amber-50/60 p-3.5 text-xs text-amber-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{t('wizard.incomeSkippedBanner')}</span>
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="income-input" className="block text-sm font-medium text-ink-primary">
                  {incomeMonthlyMode ? t('wizard.monthlyIncomeLabel') : t('wizard.incomeLabel')}
                </label>
                <button
                  type="button"
                  disabled={!consent.scopes.income}
                  onClick={() => {
                    const nextMode = !incomeMonthlyMode;
                    setIncomeMonthlyMode(nextMode);
                    if (nextMode && profile.annualFamilyIncome) {
                      setMonthlyDraft(String(Math.round(profile.annualFamilyIncome / 12)));
                    }
                  }}
                  className="inline-flex min-h-[32px] items-center rounded-md border border-brand-200 bg-brand-50 px-2.5 text-xs font-medium text-brand-800 transition-colors hover:bg-brand-100 disabled:opacity-50"
                >
                  {incomeMonthlyMode
                    ? t('wizard.switchToAnnual')
                    : t('wizard.switchToMonthly')}
                </button>
              </div>
              <div className="mt-1.5 flex gap-2">
                {incomeMonthlyMode ? (
                  <input
                    id="income-input"
                    type="number"
                    min={0}
                    inputMode="numeric"
                    disabled={!consent.scopes.income}
                    value={monthlyDraft}
                    onChange={(e) => {
                      setMonthlyDraft(e.target.value);
                      const monthly = parseNumericInput(e.target.value);
                      updateProfile({
                        annualFamilyIncome: monthly !== undefined ? monthly * 12 : undefined,
                      });
                    }}
                    className={NUMERIC_INPUT_CLS}
                    placeholder="e.g. 20,000"
                  />
                ) : (
                  <input
                    id="income-input"
                    type="number"
                    min={0}
                    inputMode="numeric"
                    disabled={!consent.scopes.income}
                    value={profile.annualFamilyIncome ?? ''}
                    onChange={(e) => {
                      const annual = parseNumericInput(e.target.value);
                      updateProfile({ annualFamilyIncome: annual });
                      setMonthlyDraft(annual ? String(Math.round(annual / 12)) : '');
                    }}
                    className={NUMERIC_INPUT_CLS}
                    placeholder="e.g. 2,40,000"
                  />
                )}
                <VoiceInputButton
                  mode="number"
                  onValue={() => {}}
                  onNumber={(num) => {
                    if (incomeMonthlyMode) {
                      setMonthlyDraft(String(num));
                      updateProfile({ annualFamilyIncome: num * 12 });
                    } else {
                      updateProfile({ annualFamilyIncome: num });
                      setMonthlyDraft(String(Math.round(num / 12)));
                    }
                  }}
                />
              </div>
              {profile.annualFamilyIncome !== undefined && profile.annualFamilyIncome > 0 && (
                <p className="mt-2 border-l-2 border-brand-600 pl-3 font-mono text-xs font-medium text-ink-primary tabular-nums">
                  {incomeMonthlyMode
                    ? t('wizard.monthlyEquivalentLine', {
                        monthly: formatINR(parseNumericInput(monthlyDraft) ?? Math.round(profile.annualFamilyIncome / 12)),
                        annual: formatINR(profile.annualFamilyIncome),
                      })
                    : formatIndianWords(profile.annualFamilyIncome, lakhUnit, croreUnit)}
                </p>
              )}
              <p className="mt-1.5 text-xs text-ink-muted">
                {t('wizard.incomeHint', { limit: formatINR(config.incomeLimitAnnual) })}
              </p>
            </div>

            <div>
              <label
                htmlFor="household-input"
                className="block text-sm font-medium text-ink-primary"
              >
                {t('wizard.householdLabel')}
              </label>
              <input
                id="household-input"
                type="number"
                min={1}
                max={20}
                value={profile.householdSize ?? 4}
                onChange={(e) =>
                  updateProfile({ householdSize: parseNumericInput(e.target.value) })
                }
                className={`mt-1.5 w-32 rounded-lg border border-paper-border bg-paper-card px-4 py-2.5 font-mono text-base font-medium text-ink-primary tabular-nums tap-target`}
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-medium text-ink-primary">
                {t('wizard.categoryLabel')}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: 'SC', label: t('wizard.categorySc') },
                    { id: 'other', label: t('wizard.categoryOther') },
                    { id: 'undisclosed', label: t('wizard.categoryUndisclosed') },
                  ] as Array<{ id: Category; label: string }>
                ).map((opt) => {
                  const active = profile.category === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      disabled={!consent.scopes.category}
                      onClick={() => updateProfile({ category: opt.id })}
                      className={`tap-target inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-medium transition-colors duration-150 ease-passbook disabled:opacity-50 ${
                        active
                          ? 'border-brand-600 bg-brand-50 text-brand-700'
                          : 'border-paper-border bg-paper-card text-ink-secondary hover:bg-paper-base hover:text-ink-primary'
                      }`}
                    >
                      {active && <Check className="h-4 w-4 shrink-0" strokeWidth={1.5} />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-ink-muted">{t('wizard.categoryNote')}</p>
            </div>
          </div>
        )}

        {/* Step 3: Location */}
        {wizardStep === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locating || !consent.scopes.location}
                className="tap-target inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white transition-colors duration-150 ease-passbook hover:bg-brand-700 disabled:opacity-50"
              >
                <LocateFixed className="h-4 w-4" strokeWidth={1.5} />
                <span>{locating ? t('wizard.locating') : t('wizard.useMyLocation')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="state-select"
                  className="block text-sm font-medium text-ink-primary"
                >
                  {t('wizard.stateLabel')}
                </label>
                <select
                  id="state-select"
                  value={selectedState}
                  disabled={!consent.scopes.location}
                  onChange={(e) =>
                    updateProfile({
                      state: e.target.value,
                      district: '',
                      lat: undefined,
                      lng: undefined,
                    })
                  }
                  className={`mt-1.5 ${INPUT_CLS}`}
                >
                  <option value="">—</option>
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="district-select"
                  className="block text-sm font-medium text-ink-primary"
                >
                  {t('wizard.districtLabel')}
                </label>
                <select
                  id="district-select"
                  value={profile.district ?? ''}
                  disabled={!consent.scopes.location || !selectedState}
                  onChange={(e) => {
                    const match = districtOptions.find((d) => d.district === e.target.value);
                    updateProfile({
                      district: e.target.value,
                      pinCode: match?.pinCode,
                      lat: match?.lat,
                      lng: match?.lng,
                    });
                    if (match) setPinDraft(match.pinCode);
                  }}
                  className={`mt-1.5 ${INPUT_CLS}`}
                >
                  <option value="">—</option>
                  {districtOptions.map((d) => (
                    <option key={d.district} value={d.district}>
                      {d.district} ({d.pinCode})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="pin-input" className="block text-sm font-medium text-ink-primary">
                {t('wizard.pinLabel')}
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="pin-input"
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  disabled={!consent.scopes.location}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  placeholder="411001"
                  className="tap-target w-44 rounded-lg border border-paper-border bg-paper-card px-3 font-mono text-sm font-medium text-ink-primary tabular-nums"
                />
                <button
                  type="button"
                  disabled={!consent.scopes.location}
                  onClick={handleApplyPin}
                  className="tap-target rounded-lg border border-paper-border bg-paper-base px-4 text-sm font-medium text-ink-primary transition-colors duration-150 ease-passbook hover:bg-paper-raised"
                >
                  {t('wizard.pinLookup')}
                </button>
              </div>
            </div>

            {profile.lat !== undefined && profile.lng !== undefined && (
              <p className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-700 tabular-nums">
                <Check className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>
                  {t('wizard.locationSet', {
                    lat: profile.lat.toFixed(4),
                    lng: profile.lng.toFixed(4),
                  })}
                </span>
              </p>
            )}
          </div>
        )}

        {/* Step 4: Review Ledger */}
        {wizardStep === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-medium text-ink-primary">{t('wizard.reviewTitle')}</h2>
              <p className="mt-1 text-sm text-ink-secondary">{t('wizard.reviewSubtitle')}</p>
            </div>
            <dl className="divide-y divide-dashed divide-paper-rule border-y border-dashed border-paper-rule text-sm">
              {[
                {
                  idx: '01',
                  label: t('wizard.steps.purpose'),
                  value:
                    profile.purpose === 'education'
                      ? t('wizard.purposeEducation')
                      : t('wizard.purposeBusiness'),
                  mono: false,
                },
                {
                  idx: '02',
                  label: t('wizard.costLabel'),
                  value: profile.projectCost
                    ? formatIndianWords(profile.projectCost, lakhUnit, croreUnit)
                    : t('wizard.reviewEmpty'),
                  mono: Boolean(profile.projectCost),
                },
                {
                  idx: '03',
                  label: t('wizard.marginLabel'),
                  value:
                    profile.marginMoney !== undefined
                      ? formatIndianWords(profile.marginMoney, lakhUnit, croreUnit)
                      : t('wizard.reviewEmpty'),
                  mono: profile.marginMoney !== undefined,
                },
                {
                  idx: '04',
                  label: t('wizard.incomeLabel'),
                  value: profile.annualFamilyIncome
                    ? formatIndianWords(profile.annualFamilyIncome, lakhUnit, croreUnit)
                    : t('wizard.reviewEmpty'),
                  mono: Boolean(profile.annualFamilyIncome),
                },
                {
                  idx: '05',
                  label: t('wizard.categoryLabel'),
                  value: translateCategory(profile.category),
                  mono: false,
                },
                {
                  idx: '06',
                  label: t('wizard.steps.location'),
                  value:
                    [profile.district, profile.state].filter(Boolean).join(', ') ||
                    t('wizard.reviewEmpty'),
                  mono: false,
                },
              ].map((row) => (
                <div
                  key={row.idx}
                  className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <dt className="flex items-center gap-3 text-ink-secondary">
                    <span className="font-mono text-xs text-ink-muted tabular-nums">{row.idx}</span>
                    <span>{row.label}</span>
                  </dt>
                  <dd
                    className={`pl-7 font-medium text-ink-primary sm:pl-0 sm:text-right ${
                      row.mono ? 'font-mono tabular-nums' : ''
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 border-l-2 border-l-rose-600 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
          >
            {errorMsg}
          </p>
        )}

        {/* Navigation buttons — single consistent deep-teal primary action */}
        <div className="passbook-rule flex flex-wrap items-center justify-between gap-3 pt-5">
          <button
            type="button"
            disabled={wizardStep === 0}
            onClick={() => {
              setErrorMsg(null);
              setWizardStep(wizardStep - 1);
            }}
            className="tap-target inline-flex items-center gap-2 rounded-lg border border-paper-border bg-paper-card px-4 text-sm font-medium text-ink-secondary transition-colors duration-150 ease-passbook hover:bg-paper-raised hover:text-ink-primary disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>{t('app.back')}</span>
          </button>

          {wizardStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="tap-target inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 text-sm font-medium text-white transition-colors duration-150 ease-passbook hover:bg-brand-700"
            >
              <span>{t('app.next')}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleFinish()}
              className="tap-target inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 text-sm font-medium text-white transition-colors duration-150 ease-passbook hover:bg-brand-700"
            >
              <span>{t('wizard.seeResult')}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
