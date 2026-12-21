import type {
  AffordabilityResult,
  AmortizationRow,
  AppConfig,
  EmiScheduleResult,
  InformalLoanComparison,
  MoratoriumMode,
  PrepaymentResult,
  QuarterlyAmortizationRow,
  ReverseFromEmiResult,
  ReverseFromSavingsResult,
  Scheme,
} from './types';

export function clampMarginMoney(
  cost: number,
  margin: number,
  minMarginShare: number,
  maxMarginShare = 0.5,
): number {
  if (!Number.isFinite(cost) || cost <= 0) return 0;
  const minMargin = Math.round(cost * minMarginShare);
  const maxMargin = Math.max(minMargin, Math.round(cost * maxMarginShare));
  if (!Number.isFinite(margin)) return minMargin;
  return Math.min(maxMargin, Math.max(minMargin, Math.round(margin)));
}

export function computeReducingEmi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / months;
  const factor = Math.pow(1 + r, months);
  return (principal * r * factor) / (factor - 1);
}

export function buildAmortizationSchedule(params: {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  moratoriumMonths: number;
  moratoriumMode: MoratoriumMode;
}): EmiScheduleResult {
  const principal = Math.max(0, Math.round(params.principal));
  const annualRate = Math.max(0, params.annualRate);
  const tenureMonths = Math.max(1, Math.round(params.tenureMonths));
  const moratoriumMonths = Math.max(0, Math.min(Math.round(params.moratoriumMonths), tenureMonths - 1));
  const repaymentMonths = Math.max(1, tenureMonths - moratoriumMonths);
  const r = annualRate / 12 / 100;
  const schedule: AmortizationRow[] = [];

  let balance = principal;
  let moratoriumInterestPaid = 0;
  let moratoriumInterestCapitalized = 0;

  // Phase 1: Moratorium months
  for (let m = 1; m <= moratoriumMonths; m++) {
    const opening = balance;
    const interest = opening * r;
    if (params.moratoriumMode === 'interest-only') {
      moratoriumInterestPaid += interest;
      schedule.push({
        month: m,
        phase: 'moratorium',
        openingBalance: round2(opening),
        emi: round2(interest),
        interest: round2(interest),
        principal: 0,
        closingBalance: round2(opening),
      });
    } else {
      // Accruing / capitalized interest added to principal
      moratoriumInterestCapitalized += interest;
      balance = opening + interest;
      schedule.push({
        month: m,
        phase: 'moratorium',
        openingBalance: round2(opening),
        emi: 0,
        interest: round2(interest),
        principal: 0,
        closingBalance: round2(balance),
      });
    }
  }

  const effectivePrincipal = balance;
  const rawEmi = computeReducingEmi(effectivePrincipal, annualRate, repaymentMonths);

  // Phase 2: Standard reducing-balance repayment months
  for (let i = 1; i <= repaymentMonths; i++) {
    const month = moratoriumMonths + i;
    const opening = balance;
    const interest = opening * r;
    let principalComponent = rawEmi - interest;
    let emi = rawEmi;

    if (i === repaymentMonths || principalComponent > opening) {
      principalComponent = opening;
      emi = principalComponent + interest;
      balance = 0;
    } else {
      balance = Math.max(0, opening - principalComponent);
    }

    schedule.push({
      month,
      phase: 'repayment',
      openingBalance: round2(opening),
      emi: round2(emi),
      interest: round2(interest),
      principal: round2(principalComponent),
      closingBalance: round2(balance),
    });
  }

  // Reconcile totals directly from rounded rows so table sums always match card totals
  const totalInterest = round2(schedule.reduce((sum, row) => sum + row.interest, 0));
  const totalPrincipalPaid = round2(schedule.reduce((sum, row) => sum + row.principal, 0));
  const totalPayable = round2(schedule.reduce((sum, row) => sum + row.emi, 0));

  const quarterlySchedule = groupByQuarter(schedule);

  return {
    principal,
    annualRate,
    tenureMonths,
    moratoriumMonths,
    repaymentMonths,
    moratoriumMode: params.moratoriumMode,
    effectivePrincipalAfterMoratorium: round2(effectivePrincipal),
    monthlyEmi: round2(rawEmi),
    moratoriumInterestPaid: round2(moratoriumInterestPaid),
    moratoriumInterestCapitalized: round2(moratoriumInterestCapitalized),
    totalInterest,
    totalPrincipalPaid,
    totalPayable,
    schedule,
    quarterlySchedule,
  };
}

function groupByQuarter(schedule: AmortizationRow[]): QuarterlyAmortizationRow[] {
  const quarters: QuarterlyAmortizationRow[] = [];
  for (let i = 0; i < schedule.length; i += 3) {
    const chunk = schedule.slice(i, i + 3);
    if (chunk.length === 0) continue;
    const startMonth = chunk[0].month;
    const endMonth = chunk[chunk.length - 1].month;
    quarters.push({
      quarter: Math.floor(i / 3) + 1,
      monthsLabel: startMonth === endMonth ? `M${startMonth}` : `M${startMonth}-M${endMonth}`,
      openingBalance: round2(chunk[0].openingBalance),
      totalPayment: round2(chunk.reduce((s, row) => s + row.emi, 0)),
      totalInterest: round2(chunk.reduce((s, row) => s + row.interest, 0)),
      totalPrincipal: round2(chunk.reduce((s, row) => s + row.principal, 0)),
      closingBalance: round2(chunk[chunk.length - 1].closingBalance),
    });
  }
  return quarters;
}

export function checkAffordability(
  monthlyEmi: number,
  annualFamilyIncome: number,
  affordabilityRatioLimit: number,
): AffordabilityResult {
  const monthlyIncome = annualFamilyIncome > 0 ? annualFamilyIncome / 12 : 0;
  if (monthlyIncome <= 0) {
    return {
      monthlyIncome: 0,
      emi: round2(monthlyEmi),
      emiRatioPct: 0,
      limitPct: round2(affordabilityRatioLimit * 100),
      withinLimit: false,
    };
  }
  const emiRatioPct = (monthlyEmi / monthlyIncome) * 100;
  const limitPct = affordabilityRatioLimit * 100;
  return {
    monthlyIncome: round2(monthlyIncome),
    emi: round2(monthlyEmi),
    emiRatioPct: round2(emiRatioPct),
    limitPct: round2(limitPct),
    withinLimit: emiRatioPct <= limitPct,
  };
}

export function simulatePrepayment(
  base: EmiScheduleResult,
  extraPayment: number,
  applyAtMonth: number = base.moratoriumMonths + 1,
): PrepaymentResult {
  const cleanExtra = Math.max(0, round2(extraPayment));
  if (cleanExtra === 0 || base.principal <= 0) {
    return {
      extraPayment: cleanExtra,
      applyAtMonth,
      originalTotalMonths: base.tenureMonths,
      newTotalMonths: base.tenureMonths,
      monthsSaved: 0,
      originalTotalInterest: base.totalInterest,
      newTotalInterest: base.totalInterest,
      interestSaved: 0,
    };
  }

  const r = base.annualRate / 12 / 100;
  const emi = base.monthlyEmi;
  let balance = base.principal;
  let totalInterest = 0;
  let months = 0;
  const safeApplyMonth = Math.max(1, Math.min(applyAtMonth, base.tenureMonths));

  for (let m = 1; m <= base.tenureMonths + 1 && balance > 0.01; m++) {
    months = m;
    const interest = balance * r;
    totalInterest += interest;

    if (m <= base.moratoriumMonths) {
      if (base.moratoriumMode === 'accruing') {
        balance += interest;
      }
      if (m === safeApplyMonth) {
        balance = Math.max(0, balance - cleanExtra);
      }
      continue;
    }

    let principalPaid = emi - interest;
    if (m === safeApplyMonth) {
      principalPaid += cleanExtra;
    }
    if (principalPaid >= balance) {
      balance = 0;
      break;
    }
    balance = Math.max(0, balance - principalPaid);
  }

  const newTotalInterest = round2(totalInterest);
  return {
    extraPayment: cleanExtra,
    applyAtMonth: safeApplyMonth,
    originalTotalMonths: base.tenureMonths,
    newTotalMonths: months,
    monthsSaved: Math.max(0, base.tenureMonths - months),
    originalTotalInterest: base.totalInterest,
    newTotalInterest,
    interestSaved: Math.max(0, round2(base.totalInterest - newTotalInterest)),
  };
}

export function reverseFromSavings(
  savings: number,
  config: AppConfig,
  schemes: Scheme[],
): ReverseFromSavingsResult {
  const cleanSavings = Math.max(0, savings);
  const maxProjectCost = Math.floor(cleanSavings / config.minMarginShare);

  if (maxProjectCost <= 0) {
    return {
      savings: cleanSavings,
      minMarginShare: config.minMarginShare,
      maxProjectCost: 0,
      loanAmount: 0,
      matchedSchemeId: 'micro',
    };
  }

  if (maxProjectCost <= config.microCostCeiling) {
    const micro = schemes.find((s) => s.id === 'micro');
    const cap = micro?.loanCap ?? 125000;
    const loanAmount = Math.round(Math.min(maxProjectCost * config.maxLoanShare, cap));
    return {
      savings: cleanSavings,
      minMarginShare: config.minMarginShare,
      maxProjectCost,
      loanAmount,
      matchedSchemeId: 'micro',
    };
  }

  if (maxProjectCost <= config.termCostCeiling) {
    const term = schemes.find((s) => s.id === 'term');
    const cap = term?.loanCap ?? 4500000;
    const loanAmount = Math.round(Math.min(maxProjectCost * config.maxLoanShare, cap));
    return {
      savings: cleanSavings,
      minMarginShare: config.minMarginShare,
      maxProjectCost,
      loanAmount,
      matchedSchemeId: 'term',
    };
  }

  return {
    savings: cleanSavings,
    minMarginShare: config.minMarginShare,
    maxProjectCost,
    loanAmount: 0,
    matchedSchemeId: 'not_covered',
  };
}

export function reverseFromTargetEmi(
  targetEmi: number,
  annualRatePct: number,
  repaymentMonths: number,
  config: AppConfig,
): ReverseFromEmiResult {
  const emi = Math.max(0, targetEmi);
  if (emi <= 0 || repaymentMonths <= 0) {
    return {
      targetEmi: emi,
      maxLoan: 0,
      maxProjectCost: 0,
      minMarginNeeded: 0,
    };
  }
  const r = annualRatePct / 12 / 100;
  let maxLoan = 0;
  if (r === 0) {
    maxLoan = emi * repaymentMonths;
  } else {
    const factor = Math.pow(1 + r, repaymentMonths);
    maxLoan = (emi * (factor - 1)) / (r * factor);
  }
  const roundedLoan = Math.round(maxLoan);
  const maxProjectCost = Math.round(roundedLoan / config.maxLoanShare);
  const minMarginNeeded = Math.max(0, maxProjectCost - roundedLoan);

  return {
    targetEmi: round2(emi),
    maxLoan: roundedLoan,
    maxProjectCost,
    minMarginNeeded,
  };
}

export function scheduleToCsv(result: EmiScheduleResult): string {
  const header = ['Month', 'Phase', 'Opening Balance (INR)', 'EMI (INR)', 'Interest (INR)', 'Principal (INR)', 'Closing Balance (INR)'];
  const rows = result.schedule.map((row) => [
    row.month,
    row.phase,
    row.openingBalance.toFixed(2),
    row.emi.toFixed(2),
    row.interest.toFixed(2),
    row.principal.toFixed(2),
    row.closingBalance.toFixed(2),
  ]);
  const footer = [
    'TOTAL',
    '',
    '',
    result.totalPayable.toFixed(2),
    result.totalInterest.toFixed(2),
    result.totalPrincipalPaid.toFixed(2),
    '0.00',
  ];
  return [header, ...rows, footer].map((cols) => cols.join(',')).join('\n');
}

export function getQuarterlyInstalment(result: EmiScheduleResult): number {
  if (result.principal <= 0) return 0;
  // Find the first full quarter entirely inside the repayment phase
  const firstRepaymentStart = result.moratoriumMonths + 1;
  const fullQuarter = result.quarterlySchedule.find((q) => {
    const firstMonthIdx = (q.quarter - 1) * 3 + 1;
    const lastMonthIdx = firstMonthIdx + 2;
    return firstMonthIdx >= firstRepaymentStart && lastMonthIdx <= result.tenureMonths;
  });
  if (fullQuarter) {
    return round2(fullQuarter.totalPayment);
  }
  return round2(result.monthlyEmi * 3);
}

export function compareWithInformalLoan(params: {
  principal: number;
  tenureMonths: number;
  schemeRate: number;
  schemeMonthlyEmi: number;
  schemeTotalInterest: number;
  informalAnnualRate: number;
  moratoriumMonths?: number;
  moratoriumMode?: MoratoriumMode;
}): InformalLoanComparison {
  const principal = Math.max(0, Math.round(params.principal));
  const tenureMonths = Math.max(1, Math.round(params.tenureMonths));
  const moratoriumMonths = Math.max(0, Math.min(Math.round(params.moratoriumMonths ?? 0), tenureMonths - 1));
  const moratoriumMode: MoratoriumMode = params.moratoriumMode ?? 'interest-only';
  const informalRate = Math.max(0, params.informalAnnualRate);

  if (principal <= 0) {
    return {
      principal: 0,
      tenureMonths,
      moratoriumMonths,
      schemeRate: params.schemeRate,
      schemeMonthlyEmi: 0,
      schemeTotalInterest: 0,
      informalRate,
      informalMonthlyEmi: 0,
      informalTotalInterest: 0,
      informalTotalPayable: 0,
      interestSaved: 0,
      monthlyDifference: 0,
    };
  }

  const informalSchedule = buildAmortizationSchedule({
    principal,
    annualRate: informalRate,
    tenureMonths,
    moratoriumMonths,
    moratoriumMode,
  });

  return {
    principal,
    tenureMonths,
    moratoriumMonths,
    schemeRate: params.schemeRate,
    schemeMonthlyEmi: round2(params.schemeMonthlyEmi),
    schemeTotalInterest: round2(params.schemeTotalInterest),
    informalRate,
    informalMonthlyEmi: informalSchedule.monthlyEmi,
    informalTotalInterest: informalSchedule.totalInterest,
    informalTotalPayable: informalSchedule.totalPayable,
    interestSaved: Math.max(0, round2(informalSchedule.totalInterest - params.schemeTotalInterest)),
    monthlyDifference: Math.max(0, round2(informalSchedule.monthlyEmi - params.schemeMonthlyEmi)),
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
