import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../src/config';
import schemesData from '../src/data/schemes.json';
import type { Scheme } from '../src/engine/types';
import { recommendScheme } from '../src/engine/recommend';
import { buildExplanationTrace } from '../src/engine/explain';
import { formatINR } from '../src/engine/format';

const schemes = schemesData as Scheme[];

describe('Eligibility and scheme recommendation engine', () => {
  it('CRITICAL CAP: cost ₹1,40,000 yields Micro Finance with loan ₹1,25,000 (NOT ₹1,26,000)', () => {
    const res = recommendScheme(
      {
        purpose: 'business',
        projectCost: 140000,
        marginMoney: 15000,
        annualFamilyIncome: 250000,
        category: 'SC',
        state: 'Maharashtra',
        district: 'Pune',
      },
      DEFAULT_CONFIG,
      schemes,
    );

    expect(res.outcome).toBe('micro');
    expect(res.scheme?.id).toBe('micro');
    expect(res.loanAmount).toBe(125000);
    expect(res.marginRequired).toBe(15000);
    expect(res.readiness).toBe('green');
  });

  it('switches to Term Loan at ₹1,40,001', () => {
    const res = recommendScheme(
      {
        purpose: 'business',
        projectCost: 140001,
        marginMoney: 14001,
        annualFamilyIncome: 250000,
        category: 'SC',
        district: 'Pune',
        state: 'Maharashtra',
      },
      DEFAULT_CONFIG,
      schemes,
    );

    expect(res.outcome).toBe('term');
    expect(res.scheme?.id).toBe('term');
    expect(res.loanAmount).toBe(126000);
    expect(res.counterfactuals.some((c) => c.id === 'switch_to_micro')).toBe(true);
  });

  it('covers exactly ₹50,00,000 under Term Loan with ₹45,00,000 cap', () => {
    const res = recommendScheme(
      {
        purpose: 'business',
        projectCost: 5000000,
        marginMoney: 500000,
        annualFamilyIncome: 500000,
        category: 'SC',
        district: 'Pune',
        state: 'Maharashtra',
      },
      DEFAULT_CONFIG,
      schemes,
    );

    expect(res.outcome).toBe('term');
    expect(res.loanAmount).toBe(4500000);
    expect(res.marginRequired).toBe(500000);
    expect(res.blockingFailures).toHaveLength(0);
  });

  it('returns not_covered at ₹50,00,001', () => {
    const res = recommendScheme(
      {
        purpose: 'business',
        projectCost: 5000001,
        marginMoney: 600000,
        annualFamilyIncome: 300000,
        category: 'SC',
        district: 'Pune',
        state: 'Maharashtra',
      },
      DEFAULT_CONFIG,
      schemes,
    );

    expect(res.outcome).toBe('not_covered');
    expect(res.scheme).toBeNull();
    expect(res.readiness).toBe('red');
    expect(res.counterfactuals.some((c) => c.id === 'lower_to_term_ceiling')).toBe(true);
  });

  it('passes income ₹5,00,000 and rejects income ₹5,00,001', () => {
    const passRes = recommendScheme(
      {
        purpose: 'business',
        projectCost: 100000,
        marginMoney: 10000,
        annualFamilyIncome: 500000,
        category: 'SC',
      },
      DEFAULT_CONFIG,
      schemes,
    );
    expect(passRes.outcome).toBe('micro');
    expect(passRes.rules.find((r) => r.ruleId === 'income_limit')?.status).toBe('pass');

    const failRes = recommendScheme(
      {
        purpose: 'business',
        projectCost: 100000,
        marginMoney: 10000,
        annualFamilyIncome: 500001,
        category: 'SC',
      },
      DEFAULT_CONFIG,
      schemes,
    );
    expect(failRes.outcome).toBe('ineligible');
    expect(failRes.rules.find((r) => r.ruleId === 'income_limit')?.status).toBe('fail');
    expect(failRes.readiness).toBe('red');
    expect(failRes.counterfactuals.some((c) => c.id === 'reduce_income')).toBe(true);
  });

  it('flags margin below 10%, negative, zero, and blank values', () => {
    const lowMargin = recommendScheme(
      {
        purpose: 'business',
        projectCost: 100000,
        marginMoney: 5000,
        annualFamilyIncome: 200000,
        category: 'SC',
      },
      DEFAULT_CONFIG,
      schemes,
    );
    expect(lowMargin.rules.find((r) => r.ruleId === 'margin_share')?.status).toBe('fail');
    expect(lowMargin.counterfactuals.some((c) => c.id === 'increase_margin')).toBe(true);

    const blankProfile = recommendScheme({ purpose: 'business' }, DEFAULT_CONFIG, schemes);
    expect(blankProfile.outcome).toBe('incomplete');
    expect(blankProfile.missingFields).toContain('projectCost');
    expect(blankProfile.missingFields).toContain('annualFamilyIncome');
    expect(blankProfile.readiness).toBe('amber');

    const zeroNegative = recommendScheme(
      { purpose: 'business', projectCost: 0, marginMoney: -100, annualFamilyIncome: 0 },
      DEFAULT_CONFIG,
      schemes,
    );
    expect(zeroNegative.outcome).toBe('incomplete');
    expect(zeroNegative.rules.find((r) => r.ruleId === 'cost_range')?.status).toBe('needs_info');
    expect(zeroNegative.rules.find((r) => r.ruleId === 'income_limit')?.status).toBe('needs_info');
  });

  it('handles Education Loan flow with explicit assumption tags and trace', () => {
    const edu = recommendScheme(
      {
        purpose: 'education',
        projectCost: 420000,
        marginMoney: 45000,
        annualFamilyIncome: 310000,
        category: 'SC',
        educationCourse: 'B.Tech',
        educationInstitution: 'Sample Institute',
        district: 'Lucknow',
        state: 'Uttar Pradesh',
      },
      DEFAULT_CONFIG,
      schemes,
    );

    expect(edu.outcome).toBe('education');
    expect(edu.scheme?.source).toBe('official');
    expect(edu.scheme?.annualRate).toBe(6.5);
    expect(edu.scheme?.loanCap).toBe(4000000);
    expect(edu.scheme?.tenureMonths).toBe(144);
    expect(edu.assumptionsUsed).toContain('assumptions.educationTerms');
    const trace = buildExplanationTrace(edu);
    expect(trace.length).toBeGreaterThanOrEqual(5);
  });

  it('formats Indian currency in lakh/crore grouping', () => {
    expect(formatINR(140000)).toBe('₹1,40,000');
    expect(formatINR(5000000)).toBe('₹50,00,000');
    expect(formatINR(125000)).toBe('₹1,25,000');
  });
});
