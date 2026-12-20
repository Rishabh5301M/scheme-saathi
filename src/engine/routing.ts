import type {
  AppConfig,
  ExclusionReason,
  Partner,
  PartnerEvaluation,
  PartnerType,
  SchemeId,
} from './types';

export interface RoutePartnersOptions {
  partners: Partner[];
  schemeId: SchemeId | null;
  config: AppConfig;
  userCoords?: { lat: number; lng: number } | null;
  selectedTypes?: PartnerType[];
  applyRadiusFilter?: boolean;
}

const EARTH_RADIUS_KM = 6371;

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function evaluatePartners(options: RoutePartnersOptions): {
  eligible: PartnerEvaluation[];
  excluded: PartnerEvaluation[];
} {
  const { partners, schemeId, config, userCoords, selectedTypes, applyRadiusFilter = false } = options;

  const evaluated: PartnerEvaluation[] = partners
    .filter((p) => !selectedTypes || selectedTypes.length === 0 || selectedTypes.includes(p.type))
    .map((partner) => {
      const distanceKm = userCoords
        ? haversineDistanceKm(userCoords.lat, userCoords.lng, partner.lat, partner.lng)
        : null;

      const exclusionReasons: ExclusionReason[] = [];

      if (schemeId && !partner.schemes.includes(schemeId)) {
        exclusionReasons.push({
          code: 'scheme_not_supported',
          detailParams: { scheme: schemeId.toUpperCase() },
        });
      }

      if (partner.npaPct > config.partnerMaxNpaPct) {
        exclusionReasons.push({
          code: 'high_npa',
          detailParams: {
            npa: partner.npaPct.toFixed(1),
            cutoff: config.partnerMaxNpaPct.toFixed(1),
          },
        });
      }

      if (partner.hasOverdues) {
        exclusionReasons.push({
          code: 'has_overdues',
          detailParams: {},
        });
      }

      if (
        applyRadiusFilter &&
        distanceKm !== null &&
        distanceKm > config.partnerSearchRadiusKm
      ) {
        exclusionReasons.push({
          code: 'out_of_radius',
          detailParams: {
            distance: distanceKm.toFixed(1),
            radius: config.partnerSearchRadiusKm,
          },
        });
      }

      return {
        partner,
        distanceKm,
        eligible: exclusionReasons.length === 0,
        exclusionReasons,
      };
    });

  const sortByDistanceThenHealth = (a: PartnerEvaluation, b: PartnerEvaluation): number => {
    if (a.distanceKm !== null && b.distanceKm !== null) {
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    } else if (a.distanceKm !== null) {
      return -1;
    } else if (b.distanceKm !== null) {
      return 1;
    }
    if (a.partner.npaPct !== b.partner.npaPct) {
      return a.partner.npaPct - b.partner.npaPct;
    }
    return a.partner.name.localeCompare(b.partner.name);
  };

  return {
    eligible: evaluated.filter((e) => e.eligible).sort(sortByDistanceThenHealth),
    excluded: evaluated.filter((e) => !e.eligible).sort(sortByDistanceThenHealth),
  };
}
