import { formatINR } from './format';
import type { ExplainTraceStep, RecommendationResult } from './types';

export function buildExplanationTrace(recommendation: RecommendationResult): ExplainTraceStep[] {
  const steps: ExplainTraceStep[] = recommendation.rules.map((rule, idx) => ({
    step: idx + 1,
    ruleId: rule.ruleId,
    status: rule.status,
    titleKey: rule.labelKey,
    detailKey: rule.messageKey,
    detailParams: rule.messageParams,
    source: rule.source,
  }));

  if (recommendation.scheme) {
    steps.push({
      step: steps.length + 1,
      ruleId: 'scheme_selected',
      status: recommendation.outcome === 'ineligible' ? 'fail' : 'pass',
      titleKey: 'explain.schemeSelectedTitle',
      detailKey:
        recommendation.outcome === 'ineligible'
          ? 'explain.schemeBlockedDetail'
          : 'explain.schemeSelectedDetail',
      detailParams: {
        schemeName: recommendation.scheme.name,
        rate: recommendation.scheme.annualRate,
        tenure: recommendation.scheme.tenureMonths,
        moratorium: recommendation.scheme.moratoriumMonths,
        cap: formatINR(recommendation.scheme.loanCap),
      },
      source: recommendation.scheme.source,
    });
  } else if (recommendation.outcome === 'not_covered') {
    steps.push({
      step: steps.length + 1,
      ruleId: 'scheme_not_covered',
      status: 'fail',
      titleKey: 'explain.notCoveredTitle',
      detailKey: 'explain.notCoveredDetail',
      detailParams: {},
      source: 'official',
    });
  }

  return steps;
}
