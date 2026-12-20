import type {
  AppConfig,
  ConsentScopes,
  Counterfactual,
  Profile,
  ReadinessLevel,
  RecommendationResult,
  Scheme,
} from './types';
import { DEFAULT_SCOPES, evaluateEligibility, resolveRawScheme } from './eligibility';
import { formatINR } from './format';

export function calculateLoanBreakdown(
  cost: number,
  scheme: Scheme,
  config: AppConfig,
  providedMargin?: number,
): { loanAmount: number; marginRequired: number } {
  if (!Number.isFinite(cost) || cost <= 0) {
    return { loanAmount: 0, marginRequired: 0 };
  }
  const effectiveLoanShare = Math.min(scheme.loanShare, config.maxLoanShare);
  const rawMaxLoan = Math.min(cost * effectiveLoanShare, scheme.loanCap);
  const minMargin = cost - rawMaxLoan;

  if (providedMargin !== undefined && Number.isFinite(providedMargin) && providedMargin > minMargin) {
    const loanAfterExtraMargin = Math.max(0, Math.min(rawMaxLoan, cost - providedMargin));
    return {
      loanAmount: Math.round(loanAfterExtraMargin),
      marginRequired: Math.round(minMargin),
    };
  }

  return {
    loanAmount: Math.round(rawMaxLoan),
    marginRequired: Math.round(minMargin),
  };
}

export function recommendScheme(
  profile: Profile,
  config: AppConfig,
  schemes: Scheme[],
  scopes: ConsentScopes = DEFAULT_SCOPES,
): RecommendationResult {
  const rules = evaluateEligibility(profile, config, schemes, scopes);
  const cost = profile.projectCost ?? 0;
  const marginProvided = profile.marginMoney ?? 0;
  const rawScheme = resolveRawScheme(profile, config, schemes);

  const missingFields: Array<keyof Profile> = [];
  if (!profile.projectCost || profile.projectCost <= 0) missingFields.push('projectCost');
  if (scopes.income && (profile.annualFamilyIncome === undefined || profile.annualFamilyIncome <= 0)) {
    missingFields.push('annualFamilyIncome');
  }
  if (profile.marginMoney === undefined || profile.marginMoney < 0) missingFields.push('marginMoney');
  if (scopes.location && !profile.district && profile.lat === undefined) missingFields.push('district');
  if (profile.purpose === 'education' && scopes.education && !profile.educationCourse) {
    missingFields.push('educationCourse');
  }

  const blockingFailures = rules.filter((r) => r.status === 'fail');
  const incomeFailed = rules.some((r) => r.ruleId === 'income_limit' && r.status === 'fail');
  const costFailed = rules.some((r) => r.ruleId === 'cost_range' && r.status === 'fail');

  let outcome: RecommendationResult['outcome'];
  let activeScheme: Scheme | null = null;
  let loanAmount = 0;
  let marginRequired = 0;

  if (!profile.projectCost || profile.projectCost <= 0) {
    outcome = 'incomplete';
  } else if (costFailed) {
    outcome = 'not_covered';
  } else if (incomeFailed) {
    outcome = 'ineligible';
    activeScheme = rawScheme;
  } else if (rawScheme) {
    outcome = rawScheme.id;
    activeScheme = rawScheme;
    const breakdown = calculateLoanBreakdown(cost, rawScheme, config, profile.marginMoney);
    loanAmount = breakdown.loanAmount;
    marginRequired = breakdown.marginRequired;
  } else {
    outcome = 'not_covered';
  }

  // Counterfactuals — concrete "What would change this result" suggestions
  const counterfactuals: Counterfactual[] = [];

  if (profile.annualFamilyIncome !== undefined && profile.annualFamilyIncome > config.incomeLimitAnnual) {
    counterfactuals.push({
      id: 'reduce_income',
      messageKey: 'counterfactuals.lowerIncome',
      messageParams: {
        diff: formatINR(profile.annualFamilyIncome - config.incomeLimitAnnual),
        limit: formatINR(config.incomeLimitAnnual),
      },
      actionField: 'annualFamilyIncome',
      suggestedValue: config.incomeLimitAnnual,
    });
  }

  if (profile.purpose === 'business' && cost > config.microCostCeiling && cost <= config.termCostCeiling) {
    const diff = cost - config.microCostCeiling;
    counterfactuals.push({
      id: 'switch_to_micro',
      messageKey: 'counterfactuals.lowerToMicro',
      messageParams: {
        diff: formatINR(diff),
        microCeiling: formatINR(config.microCostCeiling),
      },
      actionField: 'projectCost',
      suggestedValue: config.microCostCeiling,
    });
  }

  if (cost > config.termCostCeiling && profile.purpose === 'business') {
    counterfactuals.push({
      id: 'lower_to_term_ceiling',
      messageKey: 'counterfactuals.lowerToTerm',
      messageParams: {
        diff: formatINR(cost - config.termCostCeiling),
        termCeiling: formatINR(config.termCostCeiling),
      },
      actionField: 'projectCost',
      suggestedValue: config.termCostCeiling,
    });
  }

  if (
    profile.purpose === 'education' &&
    cost > config.defaultEducationCostCeiling
  ) {
    counterfactuals.push({
      id: 'lower_edu_cost',
      messageKey: 'counterfactuals.lowerToEducationCeiling',
      messageParams: {
        diff: formatINR(cost - config.defaultEducationCostCeiling),
        ceiling: formatINR(config.defaultEducationCostCeiling),
      },
      actionField: 'projectCost',
      suggestedValue: config.defaultEducationCostCeiling,
    });
  }

  if (cost > 0 && activeScheme) {
    const minMarginByPct = Math.ceil(cost * config.minMarginShare);
    if (marginProvided < minMarginByPct) {
      counterfactuals.push({
        id: 'increase_margin',
        messageKey: 'counterfactuals.increaseMargin',
        messageParams: {
          shortfall: formatINR(minMarginByPct - marginProvided),
          minMargin: formatINR(minMarginByPct),
          minPct: Math.round(config.minMarginShare * 100),
        },
        actionField: 'marginMoney',
        suggestedValue: minMarginByPct,
      });
    } else if (marginProvided < marginRequired) {
      counterfactuals.push({
        id: 'top_up_cap_margin',
        messageKey: 'counterfactuals.capMarginGap',
        messageParams: {
          extra: formatINR(marginRequired - marginProvided),
          loanCap: formatINR(activeScheme.loanCap),
        },
        actionField: 'marginMoney',
        suggestedValue: marginRequired,
      });
    }
  }

  if (!scopes.income || !scopes.category || !scopes.location) {
    counterfactuals.push({
      id: 'enable_consent',
      messageKey: 'counterfactuals.enableConsent',
      messageParams: {},
    });
  }

  // Readiness indicator (green / amber / red)
  const totalRules = rules.length;
  const passCount = rules.filter((r) => r.status === 'pass').length;
  const readinessScore = totalRules > 0 ? Math.round((passCount / totalRules) * 100) : 0;

  let readiness: ReadinessLevel = 'amber';
  if (blockingFailures.length > 0) {
    readiness = 'red';
  } else if (rules.every((r) => r.status === 'pass')) {
    readiness = 'green';
  } else if (passCount >= Math.ceil(totalRules * 0.65) && missingFields.length <= 1) {
    readiness = 'green';
  } else {
    readiness = 'amber';
  }

  const assumptionsUsed: string[] = [];
  if (activeScheme?.id === 'education') {
    assumptionsUsed.push('assumptions.educationTerms');
  }
  assumptionsUsed.push('assumptions.affordabilityLimit');
  assumptionsUsed.push('assumptions.moratoriumMode');
  assumptionsUsed.push('assumptions.partnerNpaCutoff');

  return {
    scheme: activeScheme,
    outcome,
    projectCost: cost,
    loanAmount,
    marginRequired,
    marginProvided,
    rules,
    counterfactuals,
    readiness,
    readinessScore,
    missingFields,
    blockingFailures,
    assumptionsUsed,
  };
}
