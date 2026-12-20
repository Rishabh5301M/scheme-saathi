import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../src/config';
import partnersData from '../src/data/partners.json';
import type { Partner } from '../src/engine/types';
import { evaluatePartners, haversineDistanceKm } from '../src/engine/routing';

const partners = partnersData as Partner[];

describe('Partner routing and filtering engine', () => {
  it('seeds at least 35 synthetic partners across all four partner types', () => {
    expect(partners.length).toBe(35);
    const types = new Set(partners.map((p) => p.type));
    expect(types.has('SCA')).toBe(true);
    expect(types.has('PSB')).toBe(true);
    expect(types.has('RRB')).toBe(true);
    expect(types.has('NBFC-MFI')).toBe(true);
    expect(partners.every((p) => p.synthetic === true)).toBe(true);
  });

  it('excludes partners above NPA cutoff or with overdues and records exact reasons', () => {
    const { eligible, excluded } = evaluatePartners({
      partners,
      schemeId: 'micro',
      config: DEFAULT_CONFIG,
      userCoords: { lat: 18.5204, lng: 73.8567 },
    });

    expect(eligible.length).toBeGreaterThan(0);
    expect(excluded.length).toBeGreaterThan(0);

    for (const item of eligible) {
      expect(item.partner.npaPct).toBeLessThanOrEqual(DEFAULT_CONFIG.partnerMaxNpaPct);
      expect(item.partner.hasOverdues).toBe(false);
      expect(item.partner.schemes).toContain('micro');
    }

    const highNpaExcluded = excluded.find((e) => e.partner.id === 'p08');
    expect(highNpaExcluded?.exclusionReasons.some((r) => r.code === 'high_npa')).toBe(true);

    const overdueAndNpaExcluded = excluded.find((e) => e.partner.id === 'p05');
    expect(overdueAndNpaExcluded?.exclusionReasons.some((r) => r.code === 'high_npa')).toBe(true);
    expect(overdueAndNpaExcluded?.exclusionReasons.some((r) => r.code === 'has_overdues')).toBe(true);
  });

  it('excludes partners that do not support the recommended scheme', () => {
    const { excluded } = evaluatePartners({
      partners,
      schemeId: 'education',
      config: DEFAULT_CONFIG,
    });
    const mfi = excluded.find((e) => e.partner.id === 'p04');
    expect(mfi?.exclusionReasons.some((r) => r.code === 'scheme_not_supported')).toBe(true);
  });

  it('sorts eligible partners by Haversine distance ascending', () => {
    const puneCoords = { lat: 18.5204, lng: 73.8567 };
    const { eligible } = evaluatePartners({
      partners,
      schemeId: 'micro',
      config: DEFAULT_CONFIG,
      userCoords: puneCoords,
    });

    for (let i = 1; i < eligible.length; i++) {
      const prev = eligible[i - 1].distanceKm ?? Infinity;
      const curr = eligible[i].distanceKm ?? Infinity;
      expect(curr).toBeGreaterThanOrEqual(prev);
    }

    expect(eligible[0].partner.district).toBe('Pune');
    const distSame = haversineDistanceKm(18.5204, 73.8567, 18.5204, 73.8567);
    expect(distSame).toBe(0);
  });
});
