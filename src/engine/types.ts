export type Purpose = 'business' | 'education';

export type Category = 'SC' | 'other' | 'undisclosed';

export type SchemeId = 'micro' | 'term' | 'education';

export type PartnerType = 'SCA' | 'PSB' | 'RRB' | 'NBFC-MFI';

export type MoratoriumMode = 'interest-only' | 'accruing';

export type RuleSourceTag = 'official' | 'assumption';

export type RuleStatus = 'pass' | 'fail' | 'needs_info';

export type ReadinessLevel = 'green' | 'amber' | 'red';

export type LanguageCode = 'en' | 'hi' | 'mr';

export type ProjectType =
  | 'dairy'
  | 'tailoring'
  | 'kirana'
  | 'food_stall'
  | 'e_rickshaw'
  | 'repair'
  | 'farming_allied'
  | 'other';

export interface ConsentScopes {
  income: boolean;
  category: boolean;
  location: boolean;
  education: boolean;
}

export interface ConsentState {
  acceptedAt?: string;
  receiptId?: string;
  scopes: ConsentScopes;
}

export interface Profile {
  purpose: Purpose;
  projectType?: ProjectType;
  projectCost?: number;
  marginMoney?: number;
  annualFamilyIncome?: number;
  category?: Category;
  householdSize?: number;
  state?: string;
  district?: string;
  pinCode?: string;
  lat?: number;
  lng?: number;
  educationCourse?: string;
  educationInstitution?: string;
  educationDurationMonths?: number;
  educationAdmissionConfirmed?: boolean;
  savingsOnlyMode?: boolean;
}

export interface Scheme {
  id: SchemeId;
  nameKey: string;
  name: string;
  minCost: number;
  maxCost: number;
  loanShare: number;
  loanCap: number;
  annualRate: number;
  tenureMonths: number;
  moratoriumMonths: number;
  minRate?: number;
  maxRate?: number;
  minMoratoriumMonths?: number;
  maxMoratoriumMonths?: number;
  source: RuleSourceTag;
  rateSource: RuleSourceTag;
  moratoriumSource: RuleSourceTag;
  sourceUrl?: string;
  sourceLabel?: string;
  descriptionKey: string;
}

export interface AppConfig {
  incomeLimitAnnual: number;
  minMarginShare: number;
  maxLoanShare: number;
  microCostCeiling: number;
  termCostCeiling: number;
  affordabilityEmiRatio: number;
  partnerMaxNpaPct: number;
  partnerSearchRadiusKm: number;
  defaultMoratoriumMode: MoratoriumMode;
  defaultEducationRatePct: number;
  defaultEducationMoratoriumMonths: number;
  defaultEducationTenureMonths: number;
  defaultEducationLoanCap: number;
  defaultEducationCostCeiling: number;
  sourceTags: {
    incomeLimitAnnual: RuleSourceTag;
    minMarginShare: RuleSourceTag;
    maxLoanShare: RuleSourceTag;
    microCostCeiling: RuleSourceTag;
    termCostCeiling: RuleSourceTag;
    affordabilityEmiRatio: RuleSourceTag;
    partnerMaxNpaPct: RuleSourceTag;
    defaultMoratoriumMode: RuleSourceTag;
    educationTerms: RuleSourceTag;
  };
}

export interface Partner {
  id: string;
  name: string;
  type: PartnerType;
  schemes: SchemeId[];
  state: string;
  district: string;
  pinCode: string;
  lat: number;
  lng: number;
  address: string;
  phone: string;
  fundUtilizationPct: number;
  npaPct: number;
  hasOverdues: boolean;
  synthetic: true;
}

export interface PartnerEvaluation {
  partner: Partner;
  distanceKm: number | null;
  eligible: boolean;
  exclusionReasons: ExclusionReason[];
}

export type ExclusionReasonCode =
  | 'scheme_not_supported'
  | 'high_npa'
  | 'has_overdues'
  | 'out_of_radius';

export interface ExclusionReason {
  code: ExclusionReasonCode;
  detailParams: Record<string, string | number>;
}

export interface RuleResult {
  ruleId: string;
  status: RuleStatus;
  labelKey: string;
  messageKey: string;
  messageParams: Record<string, string | number>;
  source: RuleSourceTag;
  sourceUrl?: string;
  sourceLabel?: string;
  inputField?: keyof Profile;
}

export interface Counterfactual {
  id: string;
  messageKey: string;
  messageParams: Record<string, string | number>;
  actionField?: keyof Profile;
  suggestedValue?: number | string;
}

export interface RecommendationResult {
  scheme: Scheme | null;
  outcome: SchemeId | 'not_covered' | 'ineligible' | 'incomplete';
  projectCost: number;
  loanAmount: number;
  marginRequired: number;
  marginProvided: number;
  rules: RuleResult[];
  counterfactuals: Counterfactual[];
  readiness: ReadinessLevel;
  readinessScore: number;
  missingFields: Array<keyof Profile>;
  blockingFailures: RuleResult[];
  assumptionsUsed: string[];
}

export interface AmortizationRow {
  month: number;
  phase: 'moratorium' | 'repayment';
  openingBalance: number;
  emi: number;
  interest: number;
  principal: number;
  closingBalance: number;
}

export interface QuarterlyAmortizationRow {
  quarter: number;
  monthsLabel: string;
  openingBalance: number;
  totalPayment: number;
  totalInterest: number;
  totalPrincipal: number;
  closingBalance: number;
}

export interface EmiScheduleResult {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  moratoriumMonths: number;
  repaymentMonths: number;
  moratoriumMode: MoratoriumMode;
  effectivePrincipalAfterMoratorium: number;
  monthlyEmi: number;
  moratoriumInterestPaid: number;
  moratoriumInterestCapitalized: number;
  totalInterest: number;
  totalPrincipalPaid: number;
  totalPayable: number;
  schedule: AmortizationRow[];
  quarterlySchedule: QuarterlyAmortizationRow[];
}

export interface PrepaymentResult {
  extraPayment: number;
  applyAtMonth: number;
  originalTotalMonths: number;
  newTotalMonths: number;
  monthsSaved: number;
  originalTotalInterest: number;
  newTotalInterest: number;
  interestSaved: number;
}

export interface AffordabilityResult {
  monthlyIncome: number;
  emi: number;
  emiRatioPct: number;
  limitPct: number;
  withinLimit: boolean;
}

export interface ReverseFromSavingsResult {
  savings: number;
  minMarginShare: number;
  maxProjectCost: number;
  loanAmount: number;
  matchedSchemeId: SchemeId | 'not_covered';
}

export interface ReverseFromEmiResult {
  targetEmi: number;
  maxLoan: number;
  maxProjectCost: number;
  minMarginNeeded: number;
}

export interface InformalLoanComparison {
  principal: number;
  tenureMonths: number;
  moratoriumMonths: number;
  schemeRate: number;
  schemeMonthlyEmi: number;
  schemeTotalInterest: number;
  informalRate: number;
  informalMonthlyEmi: number;
  informalTotalInterest: number;
  informalTotalPayable: number;
  interestSaved: number;
  monthlyDifference: number;
}

export type AuditAction =
  | 'consent_granted'
  | 'consent_updated'
  | 'recommendation_generated'
  | 'dispute_submitted'
  | 'config_updated'
  | 'config_reset';

export interface AuditEntry {
  index: number;
  time: string;
  action: AuditAction;
  summary: string;
  inputsSummary: string;
  resultSummary: string;
  prevHash: string;
  hash: string;
}

export interface AuditVerificationResult {
  valid: boolean;
  checkedEntries: number;
  brokenIndex: number | null;
  reason?: string;
}

export interface DisputeRecord {
  id: string;
  time: string;
  field: string;
  ruleId?: string;
  oldValue: string;
  newValue: string;
  reason: string;
  beforeOutcome: string;
  afterOutcome: string;
  beforeLoan: number;
  afterLoan: number;
}

export interface Persona {
  id: string;
  nameKey: string;
  roleKey: string;
  expectedSchemeKey: string;
  badgeColor: 'teal' | 'amber' | 'indigo' | 'rose';
  profile: Profile;
}

export interface GlossaryItem {
  id: string;
  termKey: string;
  shortKey: string;
  detailKey: string;
  exampleKey: string;
}

export interface FaqItem {
  id: string;
  category: 'eligibility' | 'schemes' | 'privacy' | 'partners' | 'repayment';
  questionKey: string;
  answerKey: string;
  keywords: string[];
}

export interface OfficerApplication {
  id: string;
  applicantAlias: string;
  district: string;
  state: string;
  schemeId: SchemeId | 'not_covered';
  projectType: string;
  projectCost: number;
  requestedLoan: number;
  annualIncome: number;
  status: 'new' | 'in_review' | 'docs_pending' | 'ineligible';
  submittedDate: string;
  synthetic: true;
}

export interface ExplainTraceStep {
  step: number;
  ruleId: string;
  status: RuleStatus;
  titleKey: string;
  detailKey: string;
  detailParams: Record<string, string | number>;
  source: RuleSourceTag;
  sourceUrl?: string;
  sourceLabel?: string;
}
