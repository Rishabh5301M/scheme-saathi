import { describe, expect, it } from 'vitest';
import { generateRepaymentCalendarIcs } from '../src/engine/calendar';

describe('Repayment calendar (.ics) generator', () => {
  it('generates valid RFC 5545 VCALENDAR with 7 events and proper escaping', () => {
    const ics = generateRepaymentCalendarIcs({
      startDate: new Date(Date.UTC(2026, 11, 21, 10, 0, 0)),
      schemeName: 'Micro Finance Scheme',
      loanAmount: 125000,
      moratoriumMonths: 3,
      monthlyEmi: 4145,
      quarterlyInstalment: 12435,
      isQuarterlyScheme: true,
      partnerName: 'Maharashtra SCA, Pune',
      partnerAddress: '12 MG Road; Camp, Pune',
      partnerPhone: '+91-20-26123456',
      pmSurajUrl: 'https://pmsuraj.dosje.gov.in',
    });

    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('PRODID:-//SchemeSaathi//Repayment Planner//EN');

    const eventCount = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
    const endCount = (ics.match(/END:VEVENT/g) ?? []).length;
    expect(eventCount).toBe(7); // doc prep + apply + moratorium end + 4 repayments
    expect(endCount).toBe(7);

    // Commas & semicolons must be escaped per RFC 5545
    expect(ics).toContain('Maharashtra SCA\\, Pune');
    expect(ics).toContain('12 MG Road\\; Camp\\, Pune');
    // Contains exact RFC-5545 escaped INR amount and quarterly labels
    expect(ics).toContain('₹12\\,435');
    expect(ics).toContain('Quarterly Instalment #1');
    expect(ics).toContain('Quarterly Instalment #4');
    expect(ics).toContain('https://pmsuraj.dosje.gov.in');
  });

  it('uses monthly labels for non-quarterly schemes', () => {
    const ics = generateRepaymentCalendarIcs({
      startDate: new Date(Date.UTC(2026, 0, 10, 8, 30, 0)),
      schemeName: 'Educational Loan Scheme',
      loanAmount: 400000,
      moratoriumMonths: 48,
      monthlyEmi: 5380,
      quarterlyInstalment: 16140,
      isQuarterlyScheme: false,
      partnerName: 'Sample PSB',
      partnerAddress: 'Main Branch, Lucknow',
      partnerPhone: '+91-522-2200111',
      pmSurajUrl: 'https://pmsuraj.dosje.gov.in',
    });

    expect(ics).toContain('Monthly Instalment #1');
    expect(ics).toContain('Monthly Instalment #4');
    expect(ics).toContain('₹5\\,380');
  });
});
