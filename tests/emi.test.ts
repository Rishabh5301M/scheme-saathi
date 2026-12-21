import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../src/config';
import schemesData from '../src/data/schemes.json';
import type { Scheme } from '../src/engine/types';
import {
  buildAmortizationSchedule,
  checkAffordability,
  clampMarginMoney,
  compareWithInformalLoan,
  getQuarterlyInstalment,
  reverseFromSavings,
  reverseFromTargetEmi,
  scheduleToCsv,
  simulatePrepayment,
} from '../src/engine/emi';
import { calculateLoanBreakdown } from '../src/engine/recommend';

const schemes = schemesData as Scheme[];

describe('EMI and amortization engine', () => {
  it('reconciles monthly & quarterly totals in interest-only moratorium mode', () => {
    const res = buildAmortizationSchedule({
      principal: 125000,
      annualRate: 6.5,
      tenureMonths: 36,
      moratoriumMonths: 3,
      moratoriumMode: 'interest-only',
    });

    expect(res.schedule).toHaveLength(36);
    expect(res.repaymentMonths).toBe(33);
    expect(res.schedule[0].phase).toBe('moratorium');
    expect(res.schedule[0].principal).toBe(0);
    expect(res.schedule[3].phase).toBe('repayment');
    expect(res.schedule[35].closingBalance).toBe(0);

    const sumPrincipal = res.schedule.reduce((s, r) => s + r.principal, 0);
    const sumInterest = res.schedule.reduce((s, r) => s + r.interest, 0);
    const sumEmi = res.schedule.reduce((s, r) => s + r.emi, 0);

    expect(Math.abs(sumPrincipal - 125000)).toBeLessThan(0.1);
    expect(Math.abs(sumInterest - res.totalInterest)).toBeLessThan(0.05);
    expect(Math.abs(sumEmi - res.totalPayable)).toBeLessThan(0.05);

    const qPrincipal = res.quarterlySchedule.reduce((s, q) => s + q.totalPrincipal, 0);
    const qInterest = res.quarterlySchedule.reduce((s, q) => s + q.totalInterest, 0);
    const qTotal = res.quarterlySchedule.reduce((s, q) => s + q.totalPayment, 0);

    expect(res.quarterlySchedule).toHaveLength(12);
    expect(Math.abs(qPrincipal - res.totalPrincipalPaid)).toBeLessThan(0.1);
    expect(Math.abs(qInterest - res.totalInterest)).toBeLessThan(0.1);
    expect(Math.abs(qTotal - res.totalPayable)).toBeLessThan(0.1);
  });

  it('reconciles monthly & quarterly totals in accruing moratorium mode', () => {
    const res = buildAmortizationSchedule({
      principal: 585000,
      annualRate: 8.0,
      tenureMonths: 84,
      moratoriumMonths: 6,
      moratoriumMode: 'accruing',
    });

    expect(res.schedule).toHaveLength(84);
    expect(res.schedule[0].emi).toBe(0);
    expect(res.moratoriumInterestCapitalized).toBeGreaterThan(0);
    expect(res.effectivePrincipalAfterMoratorium).toBeGreaterThan(585000);
    expect(res.schedule[83].closingBalance).toBe(0);

    const sumPrincipal = res.schedule.reduce((s, r) => s + r.principal, 0);
    expect(Math.abs(sumPrincipal - res.effectivePrincipalAfterMoratorium)).toBeLessThan(0.5);

    const qTotal = res.quarterlySchedule.reduce((s, q) => s + q.totalPayment, 0);
    expect(Math.abs(qTotal - res.totalPayable)).toBeLessThan(0.2);

    // Accruing mode always costs more total interest than interest-only mode
    const interestOnly = buildAmortizationSchedule({
      principal: 585000,
      annualRate: 8.0,
      tenureMonths: 84,
      moratoriumMonths: 6,
      moratoriumMode: 'interest-only',
    });
    expect(res.totalInterest).toBeGreaterThan(interestOnly.totalInterest);
  });

  it('handles prepayment what-if and saves months + interest', () => {
    const base = buildAmortizationSchedule({
      principal: 125000,
      annualRate: 6.5,
      tenureMonths: 36,
      moratoriumMonths: 3,
      moratoriumMode: 'interest-only',
    });
    const prepay = simulatePrepayment(base, 20000, 6);
    expect(prepay.monthsSaved).toBeGreaterThan(0);
    expect(prepay.interestSaved).toBeGreaterThan(0);
    expect(prepay.newTotalMonths).toBeLessThan(base.tenureMonths);
  });

  it('evaluates affordability ratio against configured 40% limit', () => {
    const ok = checkAffordability(4000, 240000, DEFAULT_CONFIG.affordabilityEmiRatio);
    expect(ok.monthlyIncome).toBe(20000);
    expect(ok.emiRatioPct).toBe(20);
    expect(ok.withinLimit).toBe(true);

    const high = checkAffordability(9000, 240000, DEFAULT_CONFIG.affordabilityEmiRatio);
    expect(high.emiRatioPct).toBe(45);
    expect(high.withinLimit).toBe(false);
  });

  it('calculates reverse affordability from savings and target EMI', () => {
    const fromSavingsMicro = reverseFromSavings(14000, DEFAULT_CONFIG, schemes);
    expect(fromSavingsMicro.maxProjectCost).toBe(140000);
    expect(fromSavingsMicro.loanAmount).toBe(125000); // capped!
    expect(fromSavingsMicro.matchedSchemeId).toBe('micro');

    const fromSavingsTerm = reverseFromSavings(50000, DEFAULT_CONFIG, schemes);
    expect(fromSavingsTerm.maxProjectCost).toBe(500000);
    expect(fromSavingsTerm.loanAmount).toBe(450000);
    expect(fromSavingsTerm.matchedSchemeId).toBe('term');

    const fromEmi = reverseFromTargetEmi(5000, 6.5, 33, DEFAULT_CONFIG);
    expect(fromEmi.maxLoan).toBeGreaterThan(140000);
    expect(fromEmi.maxProjectCost).toBeGreaterThan(fromEmi.maxLoan);
  });

  it('exports valid CSV with header, rows, and TOTAL footer', () => {
    const res = buildAmortizationSchedule({
      principal: 50000,
      annualRate: 6.5,
      tenureMonths: 12,
      moratoriumMonths: 2,
      moratoriumMode: 'interest-only',
    });
    const csv = scheduleToCsv(res);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('Month,Phase');
    expect(lines).toHaveLength(14); // header + 12 months + total
    expect(lines[13].startsWith('TOTAL,')).toBe(true);
  });

  it('REGRESSION: clamps stale marginMoney when projectCost drops so loan/EMI/schedule never zero out', () => {
    const termScheme = schemes.find((s) => s.id === 'term')!;
    const highCostMargin = 260000; // valid when cost was e.g. ₹12,00,000
    const reducedCost = 200000; // drops to ₹2,00,000

    const clampedMargin = clampMarginMoney(
      reducedCost,
      highCostMargin,
      DEFAULT_CONFIG.minMarginShare,
    );
    expect(clampedMargin).toBe(100000); // clamped to 50% max of ₹2,00,000

    const breakdown = calculateLoanBreakdown(reducedCost, termScheme, DEFAULT_CONFIG, clampedMargin);
    expect(breakdown.loanAmount).toBe(100000);

    const schedule = buildAmortizationSchedule({
      principal: breakdown.loanAmount,
      annualRate: termScheme.annualRate,
      tenureMonths: termScheme.tenureMonths,
      moratoriumMonths: termScheme.moratoriumMonths,
      moratoriumMode: 'interest-only',
    });

    expect(schedule.monthlyEmi).toBeGreaterThan(0);
    expect(schedule.totalInterest).toBeGreaterThan(0);
    expect(schedule.totalPayable).toBeGreaterThan(breakdown.loanAmount);
    expect(schedule.schedule).toHaveLength(84);
    expect(schedule.schedule.every((row) => row.emi > 0)).toBe(true);

    // Also verify upward clamping when margin is below 10%
    expect(clampMarginMoney(200000, 5000, DEFAULT_CONFIG.minMarginShare)).toBe(20000);
  });

  it('computes quarterly repayment instalment from full repayment-phase quarter', () => {
    const res = buildAmortizationSchedule({
      principal: 125000,
      annualRate: 6.5,
      tenureMonths: 36,
      moratoriumMonths: 3,
      moratoriumMode: 'interest-only',
    });
    const quarterly = getQuarterlyInstalment(res);
    expect(quarterly).toBeGreaterThan(res.monthlyEmi * 2.95);
    expect(quarterly).toBeLessThan(res.monthlyEmi * 3.05);
  });

  it('compares concessional scheme against informal moneylender loan', () => {
    const base = buildAmortizationSchedule({
      principal: 125000,
      annualRate: 6.5,
      tenureMonths: 36,
      moratoriumMonths: 3,
      moratoriumMode: 'interest-only',
    });
    const cmp = compareWithInformalLoan({
      principal: 125000,
      tenureMonths: 36,
      schemeRate: 6.5,
      schemeMonthlyEmi: base.monthlyEmi,
      schemeTotalInterest: base.totalInterest,
      informalAnnualRate: 36,
      moratoriumMonths: 3,
      moratoriumMode: 'interest-only',
    });
    expect(cmp.informalMonthlyEmi).toBeGreaterThan(cmp.schemeMonthlyEmi);
    expect(cmp.informalTotalInterest).toBeGreaterThan(cmp.schemeTotalInterest);
    expect(cmp.interestSaved).toBeGreaterThan(40000);
    expect(cmp.monthlyDifference).toBeGreaterThan(1000);
  });
});
