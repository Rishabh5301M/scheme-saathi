import type { AppConfig, ConsentScopes, Profile, RuleResult, Scheme } from './types';
import { formatINR } from './format';

const DOSJE_FAQ_URL =
  'https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/faq/';
const DOSJE_NSFDC_URL =
  'https://www.dosje.gov.in/organisation/national-scheduled-castes-finance-and-development-corporation/';
const PIB_INCOME_2026_URL =
  'https://www.pib.gov.in/PressReleaseDetail.aspx?PRID=2223171&reg=3&lang=1';

export const DEFAULT_SCOPES: ConsentScopes = {
  income: true,
  category: true,
  location: true,
  education: true,
};

export function evaluateEligibility(
  profile: Profile,
  config: AppConfig,
  schemes: Scheme[],
  scopes: ConsentScopes = DEFAULT_SCOPES,
): RuleResult[] {
  const rules: RuleResult[] = [];
  const cost = profile.projectCost;
  const income = profile.annualFamilyIncome;
  const margin = profile.marginMoney;

  // 1. Income ceiling rule
  if (!scopes.income) {
    rules.push({
      ruleId: 'income_limit',
      status: 'needs_info',
      labelKey: 'rules.income.label',
      messageKey: 'rules.income.skippedConsent',
      messageParams: { limit: formatINR(config.incomeLimitAnnual) },
      source: config.sourceTags.incomeLimitAnnual,
      sourceUrl: PIB_INCOME_2026_URL,
      sourceLabel: 'PIB / DoSJE (7 Jan 2026)',
      inputField: 'annualFamilyIncome',
    });
  } else if (income === undefined || !Number.isFinite(income)) {
    rules.push({
      ruleId: 'income_limit',
      status: 'needs_info',
      labelKey: 'rules.income.label',
      messageKey: 'rules.income.missing',
      messageParams: { limit: formatINR(config.incomeLimitAnnual) },
      source: config.sourceTags.incomeLimitAnnual,
      sourceUrl: PIB_INCOME_2026_URL,
      sourceLabel: 'PIB / DoSJE (7 Jan 2026)',
      inputField: 'annualFamilyIncome',
    });
  } else if (income <= 0) {
    rules.push({
      ruleId: 'income_limit',
      status: 'needs_info',
      labelKey: 'rules.income.label',
      messageKey: 'rules.income.invalid',
      messageParams: { limit: formatINR(config.incomeLimitAnnual) },
      source: config.sourceTags.incomeLimitAnnual,
      sourceUrl: PIB_INCOME_2026_URL,
      sourceLabel: 'PIB / DoSJE (7 Jan 2026)',
      inputField: 'annualFamilyIncome',
    });
  } else if (income <= config.incomeLimitAnnual) {
    rules.push({
      ruleId: 'income_limit',
      status: 'pass',
      labelKey: 'rules.income.label',
      messageKey: 'rules.income.pass',
      messageParams: {
        income: formatINR(income),
        limit: formatINR(config.incomeLimitAnnual),
      },
      source: config.sourceTags.incomeLimitAnnual,
      sourceUrl: PIB_INCOME_2026_URL,
      sourceLabel: 'PIB / DoSJE (7 Jan 2026)',
      inputField: 'annualFamilyIncome',
    });
  } else {
    rules.push({
      ruleId: 'income_limit',
      status: 'fail',
      labelKey: 'rules.income.label',
      messageKey: 'rules.income.fail',
      messageParams: {
        income: formatINR(income),
        limit: formatINR(config.incomeLimitAnnual),
        excess: formatINR(income - config.incomeLimitAnnual),
      },
      source: config.sourceTags.incomeLimitAnnual,
      sourceUrl: PIB_INCOME_2026_URL,
      sourceLabel: 'PIB / DoSJE (7 Jan 2026)',
      inputField: 'annualFamilyIncome',
    });
  }

  // 2. Social category rule (never hard-blocks undisclosed or other; marks clearly)
  if (!scopes.category || !profile.category || profile.category === 'undisclosed') {
    rules.push({
      ruleId: 'category_check',
      status: 'needs_info',
      labelKey: 'rules.category.label',
      messageKey: scopes.category ? 'rules.category.undisclosed' : 'rules.category.skippedConsent',
      messageParams: {},
      source: 'official',
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'category',
    });
  } else if (profile.category === 'SC') {
    rules.push({
      ruleId: 'category_check',
      status: 'pass',
      labelKey: 'rules.category.label',
      messageKey: 'rules.category.passSc',
      messageParams: {},
      source: 'official',
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'category',
    });
  } else {
    rules.push({
      ruleId: 'category_check',
      status: 'needs_info',
      labelKey: 'rules.category.label',
      messageKey: 'rules.category.other',
      messageParams: {},
      source: 'official',
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'category',
    });
  }

  // 3. Project / Education cost range rule
  const maxCeiling =
    profile.purpose === 'education'
      ? Math.max(
          config.defaultEducationCostCeiling,
          schemes.find((s) => s.id === 'education')?.maxCost ?? config.defaultEducationCostCeiling,
        )
      : config.termCostCeiling;

  const costSourceUrl =
    profile.purpose === 'education' ? DOSJE_NSFDC_URL : DOSJE_FAQ_URL;
  const costSourceLabel =
    profile.purpose === 'education' ? 'DoSJE NSFDC Schemes' : 'DoSJE NSFDC FAQ';

  if (cost === undefined || !Number.isFinite(cost) || cost <= 0) {
    rules.push({
      ruleId: 'cost_range',
      status: 'needs_info',
      labelKey: 'rules.cost.label',
      messageKey: 'rules.cost.missing',
      messageParams: { ceiling: formatINR(maxCeiling) },
      source: profile.purpose === 'education' ? config.sourceTags.educationTerms : config.sourceTags.termCostCeiling,
      sourceUrl: costSourceUrl,
      sourceLabel: costSourceLabel,
      inputField: 'projectCost',
    });
  } else if (cost > maxCeiling) {
    rules.push({
      ruleId: 'cost_range',
      status: 'fail',
      labelKey: 'rules.cost.label',
      messageKey: 'rules.cost.aboveCeiling',
      messageParams: {
        cost: formatINR(cost),
        ceiling: formatINR(maxCeiling),
        excess: formatINR(cost - maxCeiling),
      },
      source: profile.purpose === 'education' ? config.sourceTags.educationTerms : config.sourceTags.termCostCeiling,
      sourceUrl: costSourceUrl,
      sourceLabel: costSourceLabel,
      inputField: 'projectCost',
    });
  } else if (profile.purpose === 'business' && cost <= config.microCostCeiling) {
    rules.push({
      ruleId: 'cost_range',
      status: 'pass',
      labelKey: 'rules.cost.label',
      messageKey: 'rules.cost.passMicro',
      messageParams: {
        cost: formatINR(cost),
        microCeiling: formatINR(config.microCostCeiling),
      },
      source: config.sourceTags.microCostCeiling,
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'projectCost',
    });
  } else if (profile.purpose === 'business') {
    rules.push({
      ruleId: 'cost_range',
      status: 'pass',
      labelKey: 'rules.cost.label',
      messageKey: 'rules.cost.passTerm',
      messageParams: {
        cost: formatINR(cost),
        microCeiling: formatINR(config.microCostCeiling),
        termCeiling: formatINR(config.termCostCeiling),
      },
      source: config.sourceTags.termCostCeiling,
      sourceUrl: DOSJE_NSFDC_URL,
      sourceLabel: 'DoSJE NSFDC Schemes',
      inputField: 'projectCost',
    });
  } else {
    rules.push({
      ruleId: 'cost_range',
      status: 'pass',
      labelKey: 'rules.cost.label',
      messageKey: 'rules.cost.passEducation',
      messageParams: {
        cost: formatINR(cost),
        ceiling: formatINR(maxCeiling),
      },
      source: config.sourceTags.educationTerms,
      sourceUrl: DOSJE_NSFDC_URL,
      sourceLabel: 'DoSJE NSFDC Schemes',
      inputField: 'projectCost',
    });
  }

  // 4. Borrower margin money rule (>= 10% of cost)
  if (cost === undefined || !Number.isFinite(cost) || cost <= 0) {
    rules.push({
      ruleId: 'margin_share',
      status: 'needs_info',
      labelKey: 'rules.margin.label',
      messageKey: 'rules.margin.needsCost',
      messageParams: { minPct: Math.round(config.minMarginShare * 100) },
      source: config.sourceTags.minMarginShare,
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'marginMoney',
    });
  } else if (margin === undefined || !Number.isFinite(margin)) {
    rules.push({
      ruleId: 'margin_share',
      status: 'needs_info',
      labelKey: 'rules.margin.label',
      messageKey: 'rules.margin.missing',
      messageParams: {
        minMargin: formatINR(Math.ceil(cost * config.minMarginShare)),
        minPct: Math.round(config.minMarginShare * 100),
      },
      source: config.sourceTags.minMarginShare,
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'marginMoney',
    });
  } else if (margin < 0) {
    rules.push({
      ruleId: 'margin_share',
      status: 'fail',
      labelKey: 'rules.margin.label',
      messageKey: 'rules.margin.negative',
      messageParams: {
        minMargin: formatINR(Math.ceil(cost * config.minMarginShare)),
      },
      source: config.sourceTags.minMarginShare,
      sourceUrl: DOSJE_FAQ_URL,
      sourceLabel: 'DoSJE NSFDC FAQ',
      inputField: 'marginMoney',
    });
  } else {
    // Compare against the minimum required margin accounting for loan cap!
    const targetScheme = resolveRawScheme(profile, config, schemes);
    const maxLoanAllowed = targetScheme
      ? Math.min(cost * targetScheme.loanShare, targetScheme.loanCap)
      : cost * config.maxLoanShare;
    const minMarginByPct = Math.round(cost * config.minMarginShare);
    const minMarginByCap = Math.max(minMarginByPct, Math.round(cost - maxLoanAllowed));
    const marginPct = (margin / cost) * 100;

    if (margin >= minMarginByPct) {
      rules.push({
        ruleId: 'margin_share',
        status: 'pass',
        labelKey: 'rules.margin.label',
        messageKey: margin < minMarginByCap ? 'rules.margin.passWithCapNote' : 'rules.margin.pass',
        messageParams: {
          margin: formatINR(margin),
          marginPct: marginPct.toFixed(1),
          minPct: Math.round(config.minMarginShare * 100),
          minMargin: formatINR(minMarginByCap),
          extraNeeded: formatINR(Math.max(0, minMarginByCap - margin)),
        },
        source: config.sourceTags.minMarginShare,
        sourceUrl: DOSJE_FAQ_URL,
        sourceLabel: 'DoSJE NSFDC FAQ',
        inputField: 'marginMoney',
      });
    } else {
      rules.push({
        ruleId: 'margin_share',
        status: 'fail',
        labelKey: 'rules.margin.label',
        messageKey: 'rules.margin.fail',
        messageParams: {
          margin: formatINR(margin),
          marginPct: marginPct.toFixed(1),
          minPct: Math.round(config.minMarginShare * 100),
          minMargin: formatINR(minMarginByPct),
          shortfall: formatINR(Math.ceil(minMarginByPct - margin)),
        },
        source: config.sourceTags.minMarginShare,
        sourceUrl: DOSJE_FAQ_URL,
        sourceLabel: 'DoSJE NSFDC FAQ',
        inputField: 'marginMoney',
      });
    }
  }

  // 5. Education details check (when purpose === 'education')
  if (profile.purpose === 'education') {
    if (!scopes.education) {
      rules.push({
        ruleId: 'education_details',
        status: 'needs_info',
        labelKey: 'rules.education.label',
        messageKey: 'rules.education.skippedConsent',
        messageParams: {},
        source: config.sourceTags.educationTerms,
        inputField: 'educationCourse',
      });
    } else if (!profile.educationCourse || !profile.educationInstitution) {
      rules.push({
        ruleId: 'education_details',
        status: 'needs_info',
        labelKey: 'rules.education.label',
        messageKey: 'rules.education.missing',
        messageParams: {},
        source: config.sourceTags.educationTerms,
        inputField: 'educationCourse',
      });
    } else {
      rules.push({
        ruleId: 'education_details',
        status: 'pass',
        labelKey: 'rules.education.label',
        messageKey: 'rules.education.pass',
        messageParams: {
          course: profile.educationCourse,
          institution: profile.educationInstitution,
        },
        source: config.sourceTags.educationTerms,
        inputField: 'educationCourse',
      });
    }
  }

  // 6. Location readiness (needed for partner routing, never blocks eligibility)
  if (!scopes.location) {
    rules.push({
      ruleId: 'location_info',
      status: 'needs_info',
      labelKey: 'rules.location.label',
      messageKey: 'rules.location.skippedConsent',
      messageParams: {},
      source: 'official',
      inputField: 'district',
    });
  } else if (profile.lat !== undefined && profile.lng !== undefined) {
    rules.push({
      ruleId: 'location_info',
      status: 'pass',
      labelKey: 'rules.location.label',
      messageKey: 'rules.location.passCoords',
      messageParams: {
        location: [profile.district, profile.state].filter(Boolean).join(', ') || 'GPS',
      },
      source: 'official',
      inputField: 'district',
    });
  } else if (profile.state && profile.district) {
    rules.push({
      ruleId: 'location_info',
      status: 'pass',
      labelKey: 'rules.location.label',
      messageKey: 'rules.location.passDistrict',
      messageParams: {
        location: `${profile.district}, ${profile.state}`,
      },
      source: 'official',
      inputField: 'district',
    });
  } else {
    rules.push({
      ruleId: 'location_info',
      status: 'needs_info',
      labelKey: 'rules.location.label',
      messageKey: 'rules.location.missing',
      messageParams: {},
      source: 'official',
      inputField: 'district',
    });
  }

  return rules;
}

export function resolveRawScheme(
  profile: Profile,
  config: AppConfig,
  schemes: Scheme[],
): Scheme | null {
  if (profile.purpose === 'education') {
    const edu = schemes.find((s) => s.id === 'education');
    if (!edu) return null;
    const cost = profile.projectCost;
    if (cost !== undefined && cost > Math.max(edu.maxCost, config.defaultEducationCostCeiling)) {
      return null;
    }
    return edu;
  }

  const cost = profile.projectCost;
  if (cost === undefined || !Number.isFinite(cost) || cost <= 0) {
    return null;
  }
  if (cost <= config.microCostCeiling) {
    return schemes.find((s) => s.id === 'micro') ?? null;
  }
  if (cost <= config.termCostCeiling) {
    return schemes.find((s) => s.id === 'term') ?? null;
  }
  return null;
}
