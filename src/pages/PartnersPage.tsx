import { Suspense, lazy, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  LocateFixed,
  MapPin,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { INDIAN_STATES_DISTRICTS, OFFICIAL_SOURCES, PIN_COORDINATES } from '../config';
import partnersData from '../data/partners.json';
import { evaluatePartners } from '../engine/routing';
import { recommendScheme } from '../engine/recommend';
import type { ExclusionReason, Partner, PartnerType } from '../engine/types';
import { useAppStore } from '../store/useAppStore';
import { EmptyStateCard } from '../components/common/EmptyStateCard';
import { HintPopover } from '../components/common/HintPopover';
import { NextStepsTimeline } from '../components/common/NextStepsTimeline';
import { SourceBadge } from '../components/common/SourceBadge';

const PartnerMap = lazy(() => import('../components/map/PartnerMap'));
const allPartners = partnersData as Partner[];
const PARTNER_TYPES: PartnerType[] = ['SCA', 'PSB', 'RRB', 'NBFC-MFI'];

export function PartnersPage() {
  const { t } = useTranslation();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);
  const consent = useAppStore((s) => s.consent);
  const selectedPartnerId = useAppStore((s) => s.selectedPartnerId);
  const setSelectedPartner = useAppStore((s) => s.setSelectedPartner);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedType, setSelectedType] = useState<PartnerType | 'ALL'>('ALL');
  const [showExcluded, setShowExcluded] = useState(false);
  const [applyRadius, setApplyRadius] = useState(false);
  const [pinInput, setPinInput] = useState(profile.pinCode ?? '');
  const [locating, setLocating] = useState(false);

  const rec = useMemo(
    () => recommendScheme(profile, config, schemes, consent.scopes),
    [profile, config, schemes, consent.scopes],
  );

  const activeSchemeId =
    rec.outcome === 'micro' || rec.outcome === 'term' || rec.outcome === 'education'
      ? rec.outcome
      : null;

  const userCoords =
    consent.scopes.location && profile.lat !== undefined && profile.lng !== undefined
      ? { lat: profile.lat, lng: profile.lng }
      : null;

  const activeTypes = useMemo<PartnerType[]>(
    () => (selectedType === 'ALL' ? [] : [selectedType]),
    [selectedType],
  );

  const { eligible, excluded } = useMemo(() => {
    const result = evaluatePartners({
      partners: allPartners,
      schemeId: activeSchemeId,
      config,
      userCoords,
      selectedTypes: activeTypes,
      applyRadiusFilter: applyRadius,
    });
    if (selectedType === 'ALL') return result;
    return {
      eligible: result.eligible.filter((e) => e.partner.type === selectedType),
      excluded: result.excluded.filter((e) => e.partner.type === selectedType),
    };
  }, [activeSchemeId, config, userCoords, activeTypes, selectedType, applyRadius]);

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
      },
      () => {
        setLocating(false);
        showToast(t('wizard.locationDenied'));
      },
      { timeout: 8000 },
    );
  };

  const handleApplyPin = () => {
    const match = PIN_COORDINATES[pinInput.trim()];
    if (match) {
      updateProfile({
        pinCode: pinInput.trim(),
        state: match.state,
        district: match.district,
        lat: match.lat,
        lng: match.lng,
      });
      showToast(t('wizard.pinFound', { district: match.district, state: match.state }));
    } else {
      showToast(t('wizard.pinNotFound'));
    }
  };

  const handleCopyAddress = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      showToast(t('app.copied'));
    } catch {
      showToast(address);
    }
  };

  const formatReason = (reason: ExclusionReason): string => {
    switch (reason.code) {
      case 'high_npa':
        return t('partners.reasonHighNpa', reason.detailParams);
      case 'has_overdues':
        return t('partners.reasonOverdues');
      case 'scheme_not_supported':
        return t('partners.reasonScheme', reason.detailParams);
      case 'out_of_radius':
        return t('partners.reasonRadius', reason.detailParams);
    }
  };

  const selectedPartner = allPartners.find((p) => p.id === selectedPartnerId) ?? null;
  const showNbfcCallout =
    (activeSchemeId === 'micro' || !activeSchemeId) &&
    (selectedType === 'NBFC-MFI' || selectedPartner?.type === 'NBFC-MFI');

  const mapCenter: [number, number] = userCoords
    ? [userCoords.lat, userCoords.lng]
    : [20.5937, 78.9629];
  const mapZoom = userCoords ? 11 : 5;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {t('partners.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t('partners.subtitle')}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <span>{t('partners.normOverduesLabel')}</span>
            <SourceBadge
              source="official"
              sourceUrl={OFFICIAL_SOURCES.dosjeFaq}
              sourceLabel="DoSJE NSFDC FAQ"
            />
          </span>
          <span className="inline-flex items-center gap-1">
            <span>{t('partners.normNpaLabel', { pct: config.partnerMaxNpaPct.toFixed(1) })}</span>
            <HintPopover termKey="npa" />
            <SourceBadge source={config.sourceTags.partnerMaxNpaPct} />
          </span>
          <span className="inline-flex items-center gap-1">
            <span>{t('partners.scaExplainShort')}</span>
            <HintPopover termKey="sca" />
          </span>
        </div>
      </div>

      {rec.outcome === 'incomplete' && (
        <EmptyStateCard
          title={t('partners.emptyProfileTitle')}
          body={t('partners.emptyProfileBody')}
        />
      )}

      {/* Location controls & filters */}
      <section className="hc-surface bento-white rounded-[22px] border p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={locating}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
          >
            <LocateFixed className="h-4 w-4" />
            <span>{locating ? t('wizard.locating') : t('partners.useLocation')}</span>
          </button>

          <select
            aria-label={t('wizard.districtLabel')}
            value={profile.district ?? ''}
            onChange={(e) => {
              const targetDistrict = e.target.value;
              for (const [state, list] of Object.entries(INDIAN_STATES_DISTRICTS)) {
                const found = list.find((d) => d.district === targetDistrict);
                if (found) {
                  updateProfile({
                    state,
                    district: found.district,
                    pinCode: found.pinCode,
                    lat: found.lat,
                    lng: found.lng,
                  });
                  setPinInput(found.pinCode);
                  break;
                }
              }
            }}
            className="tap-target rounded-xl border border-surface-border bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">{t('partners.manualLocation')}</option>
            {Object.entries(INDIAN_STATES_DISTRICTS).flatMap(([state, list]) =>
              list.map((d) => (
                <option key={d.pinCode} value={d.district}>
                  {d.district}, {state}
                </option>
              )),
            )}
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={6}
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder={t('partners.pinPlaceholder')}
              className="tap-target w-36 rounded-xl border border-surface-border px-3 py-2 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={handleApplyPin}
              className="tap-target rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700"
            >
              {t('partners.applyPin')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedType('ALL')}
              className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold ${
                selectedType === 'ALL'
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-surface-border bg-white text-slate-700'
              }`}
            >
              {t('partners.filterAll')}
            </button>
            {PARTNER_TYPES.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedType(active ? 'ALL' : type)}
                  className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-bold ${
                    active
                      ? 'border-brand-600 bg-brand-50 text-brand-800'
                      : 'border-surface-border bg-white text-slate-700'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={applyRadius}
                onChange={(e) => setApplyRadius(e.target.checked)}
                className="h-4 w-4 rounded text-brand-600"
              />
              <span>{t('partners.radiusToggle', { km: config.partnerSearchRadiusKm })}</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800">
              <input
                type="checkbox"
                checked={showExcluded}
                onChange={(e) => setShowExcluded(e.target.checked)}
                className="h-4 w-4 rounded text-rose-600"
              />
              <span>{t('partners.showExcluded')}</span>
            </label>
          </div>
        </div>
      </section>

      {/* NBFC-MFI Rate Transparency Callout */}
      {showNbfcCallout && (
        <div className="hc-surface flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.75} aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">{t('partners.nbfcRateTitle')}</p>
            <p>
              {t('partners.nbfcRateBody')}{' '}
              <a
                href={OFFICIAL_SOURCES.dosjeFaq}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold underline decoration-amber-400 underline-offset-2 hover:text-amber-800"
              >
                <span>DoSJE FAQ</span>
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>
      )}

      {/* Post-Partner Action Timeline + .ics download */}
      {selectedPartner && (
        <NextStepsTimeline
          partner={selectedPartner}
          scheme={rec.scheme}
          loanAmount={rec.loanAmount}
          moratoriumMode={config.defaultMoratoriumMode}
        />
      )}

      {/* Lazy-loaded Leaflet Map */}
      <Suspense
        fallback={
          <div className="flex h-[340px] items-center justify-center rounded-2xl border border-surface-border bg-white text-sm text-slate-500">
            {t('app.loading')}
          </div>
        }
      >
        <PartnerMap
          center={mapCenter}
          zoom={mapZoom}
          eligible={eligible}
          excluded={excluded}
          showExcluded={showExcluded}
          userCoords={userCoords}
          selectedPartnerId={selectedPartnerId}
          onSelect={(id) => {
            setSelectedPartner(id);
            showToast(t('partners.selected'));
          }}
        />
      </Suspense>
      <p className="text-[11px] text-slate-500">{t('partners.mapHint')}</p>

      {/* Counts */}
      <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-800">
          {t('partners.eligibleCount', { count: eligible.length })}
        </span>
        <span className="rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-rose-800">
          {t('partners.excludedCount', { count: excluded.length })}
        </span>
      </div>

      {/* Eligible partner cards */}
      {eligible.length === 0 ? (
        <div className="hc-surface rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          {t('partners.noEligible')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {eligible.map(({ partner, distanceKm }) => {
            const isSelected = partner.id === selectedPartnerId;
            return (
              <article
                key={partner.id}
                className={`hc-surface rounded-[20px] border p-4 space-y-3 ${
                  isSelected ? 'bento-aurora border-brand-600' : 'bento-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-800">
                        {partner.type}
                      </span>
                      <span className="rounded-md bg-saffron-50 px-2 py-0.5 text-[11px] font-semibold text-saffron-700">
                        {t('app.syntheticTag')}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">{partner.name}</h2>
                  </div>
                  <div className="shrink-0 text-right text-xs font-bold text-brand-700">
                    {distanceKm !== null
                      ? t('partners.distanceKm', { km: distanceKm })
                      : t('partners.distanceUnknown')}
                  </div>
                </div>

                <p className="flex items-start gap-1.5 text-xs text-slate-600">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{partner.address}</span>
                </p>

                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-800">
                    {t('partners.npa', { pct: partner.npaPct.toFixed(1) })}
                  </span>
                  <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-slate-700">
                    {t('partners.fundUtil', { pct: partner.fundUtilizationPct })}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-800">
                    {t('partners.overduesNo')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPartner(partner.id);
                      showToast(t('partners.selected'));
                    }}
                    className={`tap-target inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                      isSelected
                        ? 'bg-saffron-500 text-slate-950'
                        : 'bg-brand-600 text-white hover:bg-brand-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isSelected ? t('partners.selected') : t('partners.select')}</span>
                  </button>
                  <a
                    href={`https://www.openstreetmap.org/directions?to=${partner.lat},${partner.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="tap-target inline-flex items-center gap-1 rounded-xl border border-surface-border px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-surface-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>{t('partners.directions')}</span>
                  </a>
                  <a
                    href={`tel:${partner.phone}`}
                    className="tap-target inline-flex items-center gap-1 rounded-xl border border-surface-border px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-surface-muted"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{t('partners.call')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyAddress(partner.address)}
                    className="tap-target inline-flex items-center gap-1 rounded-xl border border-surface-border px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-surface-muted"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t('partners.copyAddress')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Excluded Partners Section */}
      {showExcluded && excluded.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-rose-800">
            <ShieldAlert className="h-5 w-5" />
            <span>{t('partners.excludedCount', { count: excluded.length })}</span>
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {excluded.map(({ partner, distanceKm, exclusionReasons }) => (
              <article
                key={partner.id}
                className="hc-surface rounded-2xl border border-rose-200 bg-rose-50/70 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-rose-200 px-2 py-0.5 text-[11px] font-bold text-rose-900">
                      {t('partners.excludedBadge')} • {partner.type}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">{partner.name}</h3>
                  </div>
                  {distanceKm !== null && (
                    <span className="text-xs font-semibold text-slate-600">{distanceKm} km</span>
                  )}
                </div>
                <div className="text-xs text-rose-900">
                  <strong>{t('partners.whyExcluded')}</strong>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {exclusionReasons.map((r, idx) => (
                      <li key={idx}>{formatReason(r)}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
