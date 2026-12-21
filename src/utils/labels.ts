import type { TFunction } from 'i18next';
import { formatINR } from '../engine/format';

const FIELD_LABEL_KEYS: Record<string, string> = {
  purpose: 'fields.purpose',
  projectType: 'fields.projectType',
  projectCost: 'fields.projectCost',
  marginMoney: 'fields.marginMoney',
  annualFamilyIncome: 'fields.annualFamilyIncome',
  householdSize: 'fields.householdSize',
  category: 'fields.category',
  state: 'fields.state',
  district: 'fields.district',
  pinCode: 'fields.pinCode',
  educationCourse: 'fields.educationCourse',
  educationInstitution: 'fields.educationInstitution',
  incomeLimit: 'fields.incomeLimit',
  npaCutoff: 'fields.npaCutoff',
};

const RUPEE_FIELDS = new Set([
  'projectCost',
  'marginMoney',
  'annualFamilyIncome',
  'cost',
  'income',
  'loan',
  'incomeLimit',
]);

export function formatFieldLabel(field: string, t: TFunction): string {
  const key = FIELD_LABEL_KEYS[field];
  return key ? t(key) : field;
}

export function formatOutcomeLabel(outcome: string, t: TFunction): string {
  switch (outcome) {
    case 'micro':
      return t('schemes.micro.name');
    case 'term':
      return t('schemes.term.name');
    case 'education':
      return t('schemes.education.name');
    case 'not_covered':
      return t('result.outcomeNotCovered');
    case 'ineligible':
      return t('result.outcomeIneligible');
    case 'incomplete':
      return t('result.outcomeIncomplete');
    default:
      return outcome;
  }
}

export function formatFieldValue(field: string, raw: string, t: TFunction): string {
  if (!raw || raw === 'blank') return t('wizard.reviewEmpty');
  if (field === 'category') {
    if (raw === 'SC') return t('wizard.categorySc');
    if (raw === 'other') return t('wizard.categoryOther');
    return t('wizard.categoryUndisclosed');
  }
  if (field === 'purpose') {
    return raw === 'education' ? t('wizard.purposeEducation') : t('wizard.purposeBusiness');
  }
  if (RUPEE_FIELDS.has(field)) {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    if (cleaned !== '' && /^\d+(\.\d+)?$/.test(cleaned)) {
      return formatINR(Number(cleaned));
    }
  }
  return raw;
}

/**
 * Formats audit text for display only — never mutates the underlying hashed AuditEntry.
 */
export function formatAuditDisplayText(text: string, t: TFunction): string {
  let out = text;

  // Replace raw key:value rupee tokens such as cost:140000 or income:240000
  out = out.replace(
    /\b(cost|income|loan|incomeLimit|projectCost|marginMoney|annualFamilyIncome):\s*(\d+)\b/g,
    (_, key: string, numStr: string) => {
      const label =
        key === 'cost'
          ? t('fields.projectCost')
          : key === 'income'
            ? t('fields.annualFamilyIncome')
            : key === 'loan'
              ? t('result.loanAmount')
              : formatFieldLabel(key, t);
      return `${label}: ${formatINR(Number(numStr))}`;
    },
  );

  // Replace raw outcome tokens such as outcome:term -> micro or outcome:ineligible
  out = out.replace(
    /\boutcome\s*[: ]\s*(micro|term|education|not_covered|ineligible|incomplete)\s*->\s*(micro|term|education|not_covered|ineligible|incomplete)\b/g,
    (_, before: string, after: string) =>
      `${t('audit.result')}: ${formatOutcomeLabel(before, t)} → ${formatOutcomeLabel(after, t)}`,
  );

  out = out.replace(
    /\boutcome:\s*(micro|term|education|not_covered|ineligible|incomplete)\b/g,
    (_, val: string) => `${t('audit.result')}: ${formatOutcomeLabel(val, t)}`,
  );

  // Replace raw "-> term" arrows in completion summaries
  out = out.replace(
    /→\s*(micro|term|education|not_covered|ineligible|incomplete)\b/g,
    (_, val: string) => `→ ${formatOutcomeLabel(val, t)}`,
  );

  // Replace raw field names & raw numeric transitions like "annualFamilyIncome 240000 -> 600000"
  out = out.replace(
    /\b(annualFamilyIncome|projectCost|marginMoney)\s+(\d+)\s*->\s*(\d+)\b/g,
    (_, field: string, fromVal: string, toVal: string) =>
      `${formatFieldLabel(field, t)}: ${formatINR(Number(fromVal))} → ${formatINR(Number(toVal))}`,
  );

  for (const fieldKey of Object.keys(FIELD_LABEL_KEYS)) {
    out = out.replace(new RegExp(`\\b${fieldKey}\\b`, 'g'), formatFieldLabel(fieldKey, t));
  }

  out = out.replace(/\bpurpose:\s*(business|education)\b/g, (_, p: string) =>
    `${t('fields.purpose')}: ${p === 'education' ? t('wizard.purposeEducation') : t('wizard.purposeBusiness')}`,
  );

  out = out.replace(/\bnpaCutoff:\s*([\d.]+)\b/g, (_, n: string) => `${t('fields.npaCutoff')}: ${n}%`);
  out = out.replace(/\bdistrict:\s*([^,]+)\b/g, (_, d: string) =>
    `${t('fields.district')}: ${d === 'none' ? t('wizard.reviewEmpty') : d}`,
  );

  return out;
}
