import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  LocateFixed,
  MessageSquare,
  Milk,
  Scissors,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Truck,
  Utensils,
  Wrench,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { INDIAN_STATES_DISTRICTS, PIN_COORDINATES } from '../config';
import { formatINR, parseNumericInput } from '../engine/format';
import { recommendScheme } from '../engine/recommend';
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
  const showToast = useAppStore((s) => s.showToast);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [pinDraft, setPinDraft] = useState(profile.pinCode ?? '');

  const stepLabels = [
    t('wizard.steps.purpose'),
    t('wizard.steps.project'),
    t('wizard.steps.income'),
    t('wizard.steps.location'),
    t('wizard.steps.review'),
  ];

  const states = Object.keys(INDIAN_STATES_DISTRICTS);
  const selectedState = profile.state && INDIAN_STATES_DISTRICTS[profile.state] ? profile.state : '';
  const districtOptions = selectedState ? INDIAN_STATES_DISTRICTS[selectedState] : [];

  const savingsCalc =
    profile.savingsOnlyMode && (profile.marginMoney ?? 0) > 0
      ? reverseFromSavings(profile.marginMoney ?? 0, config, schemes)
      : null;

  const validateStep = (step: number): boolean => {
    setErrorMsg(null);
    if (step === 1) {
      if (profile.purpose === 'education' && consent.scopes.education && !profile.educationCourse?.trim()) {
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
      `purpose:${profile.purpose}, cost:${profile.projectCost ?? 0}, income:${profile.annualFamilyIncome ?? 0}`,
      `outcome:${rec.outcome}, loan:${rec.loanAmount}`,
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
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t('wizard.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t('wizard.subtitle')}</p>
        </div>
        <Link
          to="/chat"
          className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
        >
          <MessageSquare className="h-4 w-4" />
          <span>{t('wizard.switchToChat')}</span>
        </Link>
      </div>

      {/* Progress bar */}
      <div className="hc-surface rounded-2xl border border-surface-border bg-white p-4">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>{t('wizard.stepProgress', { current: wizardStep + 1, total: 5 })}</span>
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t('wizard.savedNote')}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {stepLabels.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setWizardStep(idx)}
              className="text-left"
              aria-label={label}
            >
              <div
                className={`h-2 rounded-full transition ${
                  idx <= wizardStep ? 'bg-brand-600' : 'bg-surface-muted'
                }`}
              />
              <span
                className={`mt-1 hidden truncate text-[11px] font-semibold sm:block ${
                  idx === wizardStep ? 'text-brand-700' : 'text-slate-500'
                }`}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Active step card */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 shadow-sm sm:p-6 space-y-5">
        {/* Step 0: Purpose */}
        {wizardStep === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t('wizard.purposeQuestion')}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => updateProfile({ purpose: 'business' })}
                className={`tap-target flex flex-col items-start rounded-2xl border-2 p-5 text-left transition ${
                  profile.purpose === 'business'
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-surface-border bg-white hover:bg-surface-base'
                }`}
              >
                <Briefcase className="mb-2 h-7 w-7 text-brand-700" />
                <span className="text-base font-bold text-slate-900">
                  {t('wizard.purposeBusiness')}
                </span>
                <span className="mt-1 text-xs text-slate-600">
                  {t('wizard.purposeBusinessDesc')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => updateProfile({ purpose: 'education' })}
                className={`tap-target flex flex-col items-start rounded-2xl border-2 p-5 text-left transition ${
                  profile.purpose === 'education'
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-surface-border bg-white hover:bg-surface-base'
                }`}
              >
                <GraduationCap className="mb-2 h-7 w-7 text-indigo-700" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-slate-900">
                    {t('wizard.purposeEducation')}
                  </span>
                  <SourceBadge source="assumption" />
                </div>
                <span className="mt-1 text-xs text-slate-600">
                  {t('wizard.purposeEducationDesc')}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Project & Cost OR Education */}
        {wizardStep === 1 && (
          <div className="space-y-5">
            {profile.purpose === 'business' ? (
              <>
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-900">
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
                          onClick={() => updateProfile({ projectType: item.id })}
                          className={`tap-target flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-semibold transition ${
                            active
                              ? 'border-brand-600 bg-brand-50 text-brand-800'
                              : 'border-surface-border bg-white text-slate-700 hover:bg-surface-base'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                          <span className="text-center">{t(`projectTypes.${item.id}`)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reverse savings-only toggle */}
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-saffron-200 bg-saffron-50 p-3.5">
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
                    className="mt-1 h-5 w-5 rounded border-slate-300 text-brand-600"
                  />
                  <div>
                    <span className="block text-sm font-bold text-slate-900">
                      {t('wizard.savingsOnlyToggle')}
                    </span>
                    <span className="text-xs text-slate-600">{t('wizard.savingsOnlyHelp')}</span>
                  </div>
                </label>

                {profile.savingsOnlyMode ? (
                  <div className="space-y-3">
                    <label htmlFor="savings-input" className="block text-sm font-bold text-slate-900">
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
                        className="tap-target w-full rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold"
                        placeholder="15000"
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
                    {savingsCalc && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                        <p className="font-bold">
                          {t('wizard.computedMaxCost', { cost: formatINR(savingsCalc.maxProjectCost) })}
                        </p>
                        <p>
                          {t('wizard.computedMaxLoan', { loan: formatINR(savingsCalc.loanAmount) })}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="cost-input" className="block text-sm font-bold text-slate-900">
                        {t('wizard.costLabel')}
                      </label>
                      <div className="mt-1 flex gap-2">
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
                          className="tap-target w-full rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold"
                          placeholder="140000"
                        />
                        <VoiceInputButton
                          mode="number"
                          onValue={() => {}}
                          onNumber={(num) => updateProfile({ projectCost: num })}
                        />
                      </div>
                      {profile.projectCost ? (
                        <p className="mt-1 text-xs font-medium text-brand-700">
                          {formatINR(profile.projectCost)} •{' '}
                          {t('wizard.minMarginHint', {
                            minMargin: formatINR(
                              Math.ceil(profile.projectCost * config.minMarginShare),
                            ),
                          })}
                        </p>
                      ) : null}
                      <p className="mt-1 text-xs text-slate-500">{t('wizard.capHintMicro')}</p>
                    </div>

                    <div>
                      <label htmlFor="margin-input" className="block text-sm font-bold text-slate-900">
                        {t('wizard.marginLabel')}
                      </label>
                      <div className="mt-1 flex gap-2">
                        <input
                          id="margin-input"
                          type="number"
                          min={0}
                          inputMode="numeric"
                          value={profile.marginMoney ?? ''}
                          onChange={(e) =>
                            updateProfile({ marginMoney: parseNumericInput(e.target.value) })
                          }
                          className="tap-target w-full rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold"
                          placeholder="15000"
                        />
                        <VoiceInputButton
                          mode="number"
                          onValue={() => {}}
                          onNumber={(num) => updateProfile({ marginMoney: num })}
                        />
                      </div>
                      {profile.marginMoney ? (
                        <p className="mt-1 text-xs font-medium text-slate-600">
                          {formatINR(profile.marginMoney)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{t('wizard.eduAssumedBanner')}</span>
                </div>

                <div>
                  <label htmlFor="edu-course" className="block text-sm font-bold text-slate-900">
                    {t('wizard.eduCourseLabel')}
                  </label>
                  <input
                    id="edu-course"
                    type="text"
                    value={profile.educationCourse ?? ''}
                    onChange={(e) => updateProfile({ educationCourse: e.target.value })}
                    placeholder={t('wizard.eduCoursePlaceholder')}
                    className="tap-target mt-1 w-full rounded-xl border border-surface-border px-4 py-2.5 text-base"
                  />
                </div>

                <div>
                  <label htmlFor="edu-inst" className="block text-sm font-bold text-slate-900">
                    {t('wizard.eduInstitutionLabel')}
                  </label>
                  <input
                    id="edu-inst"
                    type="text"
                    value={profile.educationInstitution ?? ''}
                    onChange={(e) => updateProfile({ educationInstitution: e.target.value })}
                    placeholder={t('wizard.eduInstitutionPlaceholder')}
                    className="tap-target mt-1 w-full rounded-xl border border-surface-border px-4 py-2.5 text-base"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="edu-cost" className="block text-sm font-bold text-slate-900">
                      {t('wizard.costLabel')}
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        id="edu-cost"
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={profile.projectCost ?? ''}
                        onChange={(e) =>
                          updateProfile({ projectCost: parseNumericInput(e.target.value) })
                        }
                        className="tap-target w-full rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold"
                        placeholder="420000"
                      />
                      <VoiceInputButton
                        mode="number"
                        onValue={() => {}}
                        onNumber={(num) => updateProfile({ projectCost: num })}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="edu-margin" className="block text-sm font-bold text-slate-900">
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
                      className="tap-target mt-1 w-full rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold"
                      placeholder="45000"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="edu-dur" className="block text-sm font-bold text-slate-900">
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
                      className="tap-target mt-1 w-full rounded-xl border border-surface-border px-4 py-2.5 text-base"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="tap-target flex w-full cursor-pointer items-center gap-2 rounded-xl border border-surface-border px-3 py-2 text-sm font-medium">
                      <input
                        type="checkbox"
                        checked={Boolean(profile.educationAdmissionConfirmed)}
                        onChange={(e) =>
                          updateProfile({ educationAdmissionConfirmed: e.target.checked })
                        }
                        className="h-4 w-4 rounded text-brand-600"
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
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                {t('wizard.incomeSkippedBanner')}
              </div>
            )}

            <div>
              <label htmlFor="income-input" className="block text-sm font-bold text-slate-900">
                {t('wizard.incomeLabel')}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="income-input"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  disabled={!consent.scopes.income}
                  value={profile.annualFamilyIncome ?? ''}
                  onChange={(e) =>
                    updateProfile({ annualFamilyIncome: parseNumericInput(e.target.value) })
                  }
                  className="tap-target w-full rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold disabled:bg-surface-muted disabled:text-slate-400"
                  placeholder="240000"
                />
                <VoiceInputButton
                  mode="number"
                  onValue={() => {}}
                  onNumber={(num) => updateProfile({ annualFamilyIncome: num })}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {profile.annualFamilyIncome ? `${formatINR(profile.annualFamilyIncome)} • ` : ''}
                {t('wizard.incomeHint', { limit: formatINR(config.incomeLimitAnnual) })}
              </p>
            </div>

            <div>
              <label htmlFor="household-input" className="block text-sm font-bold text-slate-900">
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
                className="tap-target mt-1 w-32 rounded-xl border border-surface-border px-4 py-2.5 text-base font-semibold"
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-bold text-slate-900">
                {t('wizard.categoryLabel')}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: 'SC', label: t('wizard.categorySc') },
                    { id: 'other', label: t('wizard.categoryOther') },
                    { id: 'undisclosed', label: t('wizard.categoryUndisclosed') },
                  ] as Array<{ id: Category; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!consent.scopes.category}
                    onClick={() => updateProfile({ category: opt.id })}
                    className={`tap-target rounded-xl border-2 px-3 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                      profile.category === opt.id
                        ? 'border-brand-600 bg-brand-50 text-brand-800'
                        : 'border-surface-border bg-white text-slate-700 hover:bg-surface-base'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">{t('wizard.categoryNote')}</p>
            </div>
          </div>
        )}

        {/* Step 3: Location */}
        {wizardStep === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locating || !consent.scopes.location}
                className="tap-target inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                <LocateFixed className="h-4 w-4" />
                <span>{locating ? t('wizard.locating') : t('wizard.useMyLocation')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="state-select" className="block text-sm font-bold text-slate-900">
                  {t('wizard.stateLabel')}
                </label>
                <select
                  id="state-select"
                  value={selectedState}
                  disabled={!consent.scopes.location}
                  onChange={(e) =>
                    updateProfile({ state: e.target.value, district: '', lat: undefined, lng: undefined })
                  }
                  className="tap-target mt-1 w-full rounded-xl border border-surface-border bg-white px-3 py-2.5 text-sm font-medium"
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
                <label htmlFor="district-select" className="block text-sm font-bold text-slate-900">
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
                  className="tap-target mt-1 w-full rounded-xl border border-surface-border bg-white px-3 py-2.5 text-sm font-medium"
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
              <label htmlFor="pin-input" className="block text-sm font-bold text-slate-900">
                {t('wizard.pinLabel')}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="pin-input"
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  disabled={!consent.scopes.location}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value)}
                  placeholder="411001"
                  className="tap-target w-44 rounded-xl border border-surface-border px-3 py-2 text-sm font-semibold"
                />
                <button
                  type="button"
                  disabled={!consent.scopes.location}
                  onClick={handleApplyPin}
                  className="tap-target rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
                >
                  {t('wizard.pinLookup')}
                </button>
              </div>
            </div>

            {profile.lat !== undefined && profile.lng !== undefined && (
              <p className="text-xs font-medium text-emerald-700">
                ✓ {t('wizard.locationSet', { lat: profile.lat.toFixed(4), lng: profile.lng.toFixed(4) })}
              </p>
            )}
          </div>
        )}

        {/* Step 4: Review */}
        {wizardStep === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t('wizard.reviewTitle')}</h2>
            <p className="text-sm text-slate-600">{t('wizard.reviewSubtitle')}</p>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-surface-border bg-surface-base p-3">
                <dt className="text-xs text-slate-500">{t('wizard.steps.purpose')}</dt>
                <dd className="font-bold text-slate-900">
                  {profile.purpose === 'education'
                    ? t('wizard.purposeEducation')
                    : t('wizard.purposeBusiness')}
                </dd>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-base p-3">
                <dt className="text-xs text-slate-500">{t('wizard.costLabel')}</dt>
                <dd className="font-bold text-slate-900">
                  {profile.projectCost ? formatINR(profile.projectCost) : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-base p-3">
                <dt className="text-xs text-slate-500">{t('wizard.marginLabel')}</dt>
                <dd className="font-bold text-slate-900">
                  {profile.marginMoney !== undefined ? formatINR(profile.marginMoney) : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-base p-3">
                <dt className="text-xs text-slate-500">{t('wizard.incomeLabel')}</dt>
                <dd className="font-bold text-slate-900">
                  {profile.annualFamilyIncome ? formatINR(profile.annualFamilyIncome) : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-base p-3">
                <dt className="text-xs text-slate-500">{t('wizard.categoryLabel')}</dt>
                <dd className="font-bold text-slate-900">{profile.category ?? 'undisclosed'}</dd>
              </div>
              <div className="rounded-xl border border-surface-border bg-surface-base p-3">
                <dt className="text-xs text-slate-500">{t('wizard.steps.location')}</dt>
                <dd className="font-bold text-slate-900">
                  {[profile.district, profile.state].filter(Boolean).join(', ') || '—'}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}

        {/* Navigation buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-4">
          <button
            type="button"
            disabled={wizardStep === 0}
            onClick={() => {
              setErrorMsg(null);
              setWizardStep(wizardStep - 1);
            }}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-surface-muted disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('app.back')}</span>
          </button>

          {wizardStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
            >
              <span>{t('app.next')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleFinish()}
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-saffron-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow hover:bg-saffron-200"
            >
              <span>{t('wizard.seeResult')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
