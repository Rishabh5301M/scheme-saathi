import type { AppConfig } from './engine/types';

export const OFFICIAL_SOURCES = {
  dosjeFaq:
    'https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/faq/',
  dosjeNsfdc:
    'https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/',
  pibIncome2026:
    'https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2223171&reg=3&lang=1',
  pmSuraj: 'https://pmsuraj.dosje.gov.in',
  nsfdcHelpline: '1800-11-0396',
  nbfcMfiMicroRatePct: 15.0,
} as const;

export const DEFAULT_CONFIG: AppConfig = {
  incomeLimitAnnual: 500000,
  minMarginShare: 0.1,
  maxLoanShare: 0.9,
  microCostCeiling: 140000,
  termCostCeiling: 5000000,
  affordabilityEmiRatio: 0.4,
  partnerMaxNpaPct: 8.0,
  partnerSearchRadiusKm: 250,
  defaultMoratoriumMode: 'interest-only',
  defaultEducationRatePct: 6.5,
  defaultEducationMoratoriumMonths: 48,
  defaultEducationTenureMonths: 144,
  defaultEducationLoanCap: 4000000,
  defaultEducationCostCeiling: 4500000,
  sourceTags: {
    incomeLimitAnnual: 'official',
    minMarginShare: 'official',
    maxLoanShare: 'official',
    microCostCeiling: 'official',
    termCostCeiling: 'official',
    affordabilityEmiRatio: 'assumption',
    partnerMaxNpaPct: 'assumption',
    defaultMoratoriumMode: 'assumption',
    educationTerms: 'official',
  },
};

export const INDIAN_STATES_DISTRICTS: Record<string, Array<{ district: string; pinCode: string; lat: number; lng: number }>> = {
  Maharashtra: [
    { district: 'Pune', pinCode: '411001', lat: 18.5204, lng: 73.8567 },
    { district: 'Nagpur', pinCode: '440001', lat: 21.1458, lng: 79.0882 },
    { district: 'Nashik', pinCode: '422001', lat: 19.9975, lng: 73.7898 },
    { district: 'Thane', pinCode: '400601', lat: 19.2183, lng: 72.9781 },
  ],
  Odisha: [
    { district: 'Khordha', pinCode: '751001', lat: 20.2961, lng: 85.8245 },
    { district: 'Cuttack', pinCode: '753001', lat: 20.4625, lng: 85.883 },
    { district: 'Puri', pinCode: '752001', lat: 19.8135, lng: 85.8312 },
  ],
  'Uttar Pradesh': [
    { district: 'Lucknow', pinCode: '226001', lat: 26.8467, lng: 80.9462 },
    { district: 'Varanasi', pinCode: '221001', lat: 25.3176, lng: 82.9739 },
    { district: 'Kanpur Nagar', pinCode: '208001', lat: 26.4499, lng: 80.3319 },
  ],
  Karnataka: [
    { district: 'Bengaluru Urban', pinCode: '560001', lat: 12.9716, lng: 77.5946 },
    { district: 'Mysuru', pinCode: '570001', lat: 12.2958, lng: 76.6394 },
  ],
  Rajasthan: [
    { district: 'Jaipur', pinCode: '302001', lat: 26.9124, lng: 75.7873 },
    { district: 'Jodhpur', pinCode: '342001', lat: 26.2389, lng: 73.0243 },
  ],
  'Madhya Pradesh': [
    { district: 'Bhopal', pinCode: '462001', lat: 23.2599, lng: 77.4126 },
    { district: 'Indore', pinCode: '452001', lat: 22.7196, lng: 75.8577 },
  ],
};

export const PIN_COORDINATES: Record<string, { state: string; district: string; lat: number; lng: number }> = Object.entries(
  INDIAN_STATES_DISTRICTS,
).reduce<Record<string, { state: string; district: string; lat: number; lng: number }>>((acc, [state, districts]) => {
  for (const item of districts) {
    acc[item.pinCode] = { state, district: item.district, lat: item.lat, lng: item.lng };
  }
  return acc;
}, {});

export function cloneConfig(cfg: AppConfig): AppConfig {
  return {
    ...cfg,
    sourceTags: { ...cfg.sourceTags },
  };
}
