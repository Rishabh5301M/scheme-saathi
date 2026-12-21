import { useMemo, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import appsData from '../data/officerApplications.json';
import { cloneConfig } from '../config';
import { formatINR } from '../engine/format';
import { formatOutcomeLabel } from '../utils/labels';
import type { AppConfig, OfficerApplication, Scheme, SchemeId } from '../engine/types';
import { useAppStore } from '../store/useAppStore';

const applications = appsData as OfficerApplication[];

export function OfficerPage() {
  const { t } = useTranslation();
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const updateLiveConfigAndSchemes = useAppStore((s) => s.updateLiveConfigAndSchemes);
  const resetLiveConfigAndSchemes = useAppStore((s) => s.resetLiveConfigAndSchemes);
  const showToast = useAppStore((s) => s.showToast);

  const [schemeFilter, setSchemeFilter] = useState<'all' | SchemeId | 'not_covered'>('all');
  const [editorTab, setEditorTab] = useState<'form' | 'json'>('form');
  const [draftConfig, setDraftConfig] = useState<AppConfig>(cloneConfig(config));
  const [draftSchemes, setDraftSchemes] = useState<Scheme[]>(schemes.map((s) => ({ ...s })));
  const [jsonText, setJsonText] = useState<string>(
    JSON.stringify({ config, schemes }, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);

  const filteredApps = useMemo(() => {
    if (schemeFilter === 'all') return applications;
    return applications.filter((a) => a.schemeId === schemeFilter);
  }, [schemeFilter]);

  const bySchemeData = useMemo(() => {
    const counts: Record<string, number> = { micro: 0, term: 0, education: 0, not_covered: 0 };
    for (const app of applications) {
      counts[app.schemeId] = (counts[app.schemeId] ?? 0) + 1;
    }
    return Object.entries(counts).map(([key, count]) => ({
      name: formatOutcomeLabel(key, t),
      count,
    }));
  }, [t]);

  const byDistrictData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const app of applications) {
      counts[app.district] = (counts[app.district] ?? 0) + 1;
    }
    return Object.entries(counts).map(([district, count]) => ({
      district: district === 'Bengaluru Urban' ? 'Bengaluru' : district,
      fullDistrict: district,
      count,
    }));
  }, []);

  const updateDraftScheme = (id: SchemeId, patch: Partial<Scheme>) => {
    setDraftSchemes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
  };

  const handleSaveForm = async () => {
    await updateLiveConfigAndSchemes(draftConfig, draftSchemes);
    setJsonText(JSON.stringify({ config: draftConfig, schemes: draftSchemes }, null, 2));
    setJsonError(null);
    showToast(t('officer.savedToast'));
  };

  const handleSaveJson = async () => {
    try {
      const parsed = JSON.parse(jsonText) as { config?: AppConfig; schemes?: Scheme[] };
      if (!parsed.config || !Array.isArray(parsed.schemes)) {
        setJsonError(t('officer.invalidJson'));
        return;
      }
      setDraftConfig(cloneConfig(parsed.config));
      setDraftSchemes(parsed.schemes.map((s) => ({ ...s })));
      await updateLiveConfigAndSchemes(parsed.config, parsed.schemes);
      setJsonError(null);
      showToast(t('officer.savedToast'));
    } catch {
      setJsonError(t('officer.invalidJson'));
    }
  };

  const handleReset = async () => {
    await resetLiveConfigAndSchemes();
    const fresh = useAppStore.getState();
    setDraftConfig(cloneConfig(fresh.config));
    setDraftSchemes(fresh.schemes.map((s) => ({ ...s })));
    setJsonText(JSON.stringify({ config: fresh.config, schemes: fresh.schemes }, null, 2));
    setJsonError(null);
    showToast(t('officer.resetToast'));
  };

  const microDraft = draftSchemes.find((s) => s.id === 'micro');
  const termDraft = draftSchemes.find((s) => s.id === 'term');
  const eduDraft = draftSchemes.find((s) => s.id === 'education');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('officer.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('officer.subtitle')}</p>
      </div>

      <div className="hc-surface rounded-xl border border-saffron-200 bg-saffron-50 p-3.5 text-xs font-semibold text-saffron-700">
        {t('officer.demoBanner')}
      </div>

      {/* Aggregate Charts */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink-primary">{t('officer.chartsTitle')}</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="hc-surface rounded-2xl border border-paper-border bg-paper-card p-5">
            <h3 className="mb-3 text-sm font-medium text-ink-secondary">
              {t('officer.chartByScheme')}
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bySchemeData} barCategoryGap="34%">
                  <CartesianGrid vertical={false} stroke="rgba(31, 27, 22, 0.12)" />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#6F665B' }}
                    angle={-18}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#6F665B', fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(15, 92, 92, 0.05)' }}
                    contentStyle={{
                      backgroundColor: '#FDFBF7',
                      borderColor: 'rgba(31, 27, 22, 0.12)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                  />
                  <Bar dataKey="count" fill="#0F5C5C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="hc-surface rounded-2xl border border-paper-border bg-paper-card p-5">
            <h3 className="mb-3 text-sm font-medium text-ink-secondary">
              {t('officer.chartByDistrict')}
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byDistrictData} barCategoryGap="34%">
                  <CartesianGrid vertical={false} stroke="rgba(31, 27, 22, 0.12)" />
                  <XAxis
                    dataKey="district"
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: '#6F665B' }}
                    angle={-25}
                    textAnchor="end"
                    height={56}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#6F665B', fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(217, 138, 78, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#FDFBF7',
                      borderColor: 'rgba(31, 27, 22, 0.12)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                  />
                  <Bar dataKey="count" fill="#D98A4E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Synthetic Incoming Applications Table */}
      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">{t('officer.applicationsTitle')}</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'micro', 'term', 'education', 'not_covered'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSchemeFilter(key)}
                className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold ${
                  schemeFilter === key
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-surface-border bg-white text-slate-700'
                }`}
              >
                {key === 'all' ? t('officer.allSchemes') : formatOutcomeLabel(key, t)}
              </button>
            ))}
          </div>
        </div>

        <table className="w-full min-w-[640px] text-left text-xs">
          <thead>
            <tr className="border-b border-surface-border text-slate-500 uppercase">
              <th className="py-2 pr-2">{t('officer.colId')}</th>
              <th className="py-2 px-2">{t('officer.colApplicant')}</th>
              <th className="py-2 px-2">{t('officer.colDistrict')}</th>
              <th className="py-2 px-2">{t('officer.colScheme')}</th>
              <th className="py-2 px-2 text-right">{t('officer.colCost')}</th>
              <th className="py-2 px-2 text-right">{t('officer.colLoan')}</th>
              <th className="py-2 pl-2">{t('officer.colStatus')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {filteredApps.map((app) => (
              <tr key={app.id}>
                <td className="py-2.5 pr-2 font-mono font-bold">{app.id}</td>
                <td className="py-2.5 px-2 font-semibold">{app.applicantAlias}</td>
                <td className="py-2.5 px-2">{app.district}, {app.state}</td>
                <td className="py-2.5 px-2 font-semibold text-brand-700">
                  {formatOutcomeLabel(app.schemeId, t)}
                </td>
                <td className="py-2.5 px-2 text-right">{formatINR(app.projectCost)}</td>
                <td className="py-2.5 px-2 text-right">{formatINR(app.requestedLoan)}</td>
                <td className="py-2.5 pl-2">
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 font-semibold text-slate-700">
                    {t(`officer.status.${app.status}`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Live Scheme & Config Parameter Editor */}
      <section className="hc-surface rounded-2xl border border-brand-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">{t('officer.editorTitle')}</h2>
          <div className="inline-flex rounded-xl border border-surface-border bg-surface-base p-0.5">
            <button
              type="button"
              onClick={() => setEditorTab('form')}
              className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold ${
                editorTab === 'form' ? 'bg-brand-600 text-white' : 'text-slate-700'
              }`}
            >
              {t('officer.editorFormTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setJsonText(JSON.stringify({ config: draftConfig, schemes: draftSchemes }, null, 2));
                setEditorTab('json');
              }}
              className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold ${
                editorTab === 'json' ? 'bg-brand-600 text-white' : 'text-slate-700'
              }`}
            >
              {t('officer.editorJsonTab')}
            </button>
          </div>
        </div>

        {editorTab === 'form' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldIncomeLimit')}
              <input
                type="number"
                value={draftConfig.incomeLimitAnnual}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, incomeLimitAnnual: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldMicroCeiling')}
              <input
                type="number"
                value={draftConfig.microCostCeiling}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, microCostCeiling: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldTermCeiling')}
              <input
                type="number"
                value={draftConfig.termCostCeiling}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, termCostCeiling: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldMicroCap')}
              <input
                type="number"
                value={microDraft?.loanCap ?? 125000}
                onChange={(e) =>
                  updateDraftScheme('micro', { loanCap: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldMicroRate')}
              <input
                type="number"
                step={0.25}
                value={microDraft?.annualRate ?? 6.5}
                onChange={(e) =>
                  updateDraftScheme('micro', { annualRate: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldTermCap')}
              <input
                type="number"
                value={termDraft?.loanCap ?? 4500000}
                onChange={(e) =>
                  updateDraftScheme('term', { loanCap: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldTermRate')}
              <input
                type="number"
                step={0.25}
                value={termDraft?.annualRate ?? 8.0}
                onChange={(e) =>
                  updateDraftScheme('term', { annualRate: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldEduRate')}
              <input
                type="number"
                step={0.25}
                value={eduDraft?.annualRate ?? 7.5}
                onChange={(e) => {
                  const rate = Number(e.target.value) || 0;
                  updateDraftScheme('education', { annualRate: rate });
                  setDraftConfig({ ...draftConfig, defaultEducationRatePct: rate });
                }}
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldEduMoratorium')}
              <input
                type="number"
                value={eduDraft?.moratoriumMonths ?? 6}
                onChange={(e) => {
                  const m = Number(e.target.value) || 0;
                  updateDraftScheme('education', { moratoriumMonths: m });
                  setDraftConfig({ ...draftConfig, defaultEducationMoratoriumMonths: m });
                }}
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldAffordability')}
              <input
                type="number"
                value={Math.round(draftConfig.affordabilityEmiRatio * 100)}
                onChange={(e) =>
                  setDraftConfig({
                    ...draftConfig,
                    affordabilityEmiRatio: Math.max(0.1, (Number(e.target.value) || 40) / 100),
                  })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              {t('officer.fieldNpaCutoff')}
              <input
                type="number"
                step={0.5}
                value={draftConfig.partnerMaxNpaPct}
                onChange={(e) =>
                  setDraftConfig({ ...draftConfig, partnerMaxNpaPct: Number(e.target.value) || 0 })
                }
                className="tap-target mt-1 w-full rounded-xl border border-surface-border px-3 py-2 text-sm"
              />
            </label>
          </div>
        ) : (
          <div className="space-y-2">
            <textarea
              rows={14}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full rounded-xl border border-surface-border bg-slate-950 p-3 font-mono text-xs text-emerald-300"
            />
            {jsonError && (
              <p role="alert" className="text-xs font-bold text-rose-700">
                {jsonError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => void (editorTab === 'form' ? handleSaveForm() : handleSaveJson())}
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            <Save className="h-4 w-4" />
            <span>{t('officer.applyChanges')}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            className="tap-target inline-flex items-center gap-2 rounded-xl border border-surface-border bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-surface-muted"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t('officer.resetDefaults')}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
