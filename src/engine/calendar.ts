import { formatINR } from './format';

export interface RepaymentCalendarInput {
  startDate: Date;
  schemeName: string;
  loanAmount: number;
  moratoriumMonths: number;
  monthlyEmi: number;
  quarterlyInstalment: number;
  isQuarterlyScheme: boolean;
  partnerName: string;
  partnerAddress: string;
  partnerPhone: string;
  pmSurajUrl: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function formatIcsTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function addDays(base: Date, days: number): Date {
  const next = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()));
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function addMonths(base: Date, months: number): Date {
  const next = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate()));
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

function buildEvent(params: {
  uid: string;
  dtStamp: string;
  startDate: Date;
  summary: string;
  description: string;
  location?: string;
}): string[] {
  const dtStart = formatIcsDate(params.startDate);
  const dtEnd = formatIcsDate(addDays(params.startDate, 1));
  const lines = [
    'BEGIN:VEVENT',
    `UID:${params.uid}`,
    `DTSTAMP:${params.dtStamp}`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${escapeIcsText(params.summary)}`,
    `DESCRIPTION:${escapeIcsText(params.description)}`,
  ];
  if (params.location) {
    lines.push(`LOCATION:${escapeIcsText(params.location)}`);
  }
  lines.push('END:VEVENT');
  return lines;
}

/**
 * Generates an RFC 5545 compliant .ics calendar containing:
 * 1) Document prep reminder (+3 days)
 * 2) Submit application reminder (+7 days)
 * 3) Moratorium end alert
 * 4) First 4 scheduled repayment dates (quarterly or monthly)
 */
export function generateRepaymentCalendarIcs(input: RepaymentCalendarInput): string {
  const base = input.startDate;
  const dtStamp = formatIcsTimestamp(base);
  const stampId = formatIcsDate(base);
  const partnerInfo = `${input.partnerName} | ${input.partnerAddress} | Tel: ${input.partnerPhone}`;

  const docPrepDate = addDays(base, 3);
  const applyDate = addDays(base, 7);
  const sanctionOffsetMonths = 1;
  const moratoriumEndDate = addMonths(base, sanctionOffsetMonths + Math.max(0, input.moratoriumMonths));

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SchemeSaathi//Repayment Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:SchemeSaathi Repayment Plan',
  ];

  // 1. Document prep reminder (+3 days)
  lines.push(
    ...buildEvent({
      uid: `schemesaathi-docs-${stampId}@local`,
      dtStamp,
      startDate: docPrepDate,
      summary: `Prepare & verify documents — ${input.schemeName}`,
      description: `Check identical name spelling across Aadhaar, Caste Certificate, Income Certificate, and Bank Passbook. Selected partner: ${partnerInfo}. Estimated loan: ${formatINR(input.loanAmount)}.`,
      location: input.partnerAddress,
    }),
  );

  // 2. Submit application reminder (+7 days)
  lines.push(
    ...buildEvent({
      uid: `schemesaathi-apply-${stampId}@local`,
      dtStamp,
      startDate: applyDate,
      summary: `Submit loan application — ${input.partnerName}`,
      description: `Visit ${input.partnerName} (${input.partnerPhone}) or apply online via PM-SURAJ: ${input.pmSurajUrl}. Scheme: ${input.schemeName}. Estimated loan: ${formatINR(input.loanAmount)}.`,
      location: input.partnerAddress,
    }),
  );

  // 3. Moratorium end alert
  lines.push(
    ...buildEvent({
      uid: `schemesaathi-moratorium-end-${stampId}@local`,
      dtStamp,
      startDate: moratoriumEndDate,
      summary: `Moratorium period ends — ${input.schemeName}`,
      description: `Your estimated ${input.moratoriumMonths}-month moratorium concludes around this date (assuming sanction in ~1 month). Confirm exact repayment start date with ${input.partnerName} (${input.partnerPhone}).`,
      location: input.partnerAddress,
    }),
  );

  // 4. First 4 scheduled repayment dates
  const stepMonths = input.isQuarterlyScheme ? 3 : 1;
  const instalmentAmount = input.isQuarterlyScheme ? input.quarterlyInstalment : input.monthlyEmi;
  const label = input.isQuarterlyScheme ? 'Quarterly' : 'Monthly';

  for (let i = 1; i <= 4; i++) {
    const dueDate = addMonths(moratoriumEndDate, i * stepMonths);
    lines.push(
      ...buildEvent({
        uid: `schemesaathi-repay-${i}-${stampId}@local`,
        dtStamp,
        startDate: dueDate,
        summary: `${label} Instalment #${i} — ${formatINR(instalmentAmount)} (${input.schemeName})`,
        description: `Estimated ${label.toLowerCase()} repayment #${i} of ${formatINR(instalmentAmount)} (approx. monthly equivalent ${formatINR(input.monthlyEmi)}) for ${input.schemeName}. Loan: ${formatINR(input.loanAmount)}. Channel partner: ${partnerInfo}. Confirm final dates on your sanction letter.`,
        location: input.partnerAddress,
      }),
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
