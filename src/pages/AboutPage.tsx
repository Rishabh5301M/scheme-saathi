import { useTranslation } from 'react-i18next';
import { OFFICIAL_SOURCES } from '../config';
import { formatINR } from '../engine/format';
import { useAppStore } from '../store/useAppStore';
import { SourceBadge } from '../components/common/SourceBadge';

export function AboutPage() {
  const { t } = useTranslation();
  const config = useAppStore((s) => s.config);
  const schemes = useAppStore((s) => s.schemes);

  const micro = schemes.find((s) => s.id === 'micro');
  const term = schemes.find((s) => s.id === 'term');
  const edu = schemes.find((s) => s.id === 'education');

  const rows: Array<{
    param: string;
    val: string;
    source: 'official' | 'assumption';
    sourceUrl?: string;
    sourceLabel?: string;
  }> = [
    {
      param: 'Annual family income limit (rural & urban, eff. 7 Jan 2026)',
      val: `<= ${formatINR(config.incomeLimitAnnual)}`,
      source: config.sourceTags.incomeLimitAnnual,
      sourceUrl: OFFICIAL_SOURCES.pibIncome2026,
      sourceLabel: 'PIB / DoSJE (7 Jan 2026)',
    },
    {
      param: 'Loan share / Borrower margin',
      val: `Up to ${Math.round(config.maxLoanShare * 100)}% loan / >= ${Math.round(config.minMarginShare * 100)}% margin`,
      source: config.sourceTags.maxLoanShare,
      sourceUrl: OFFICIAL_SOURCES.dosjeFaq,
      sourceLabel: 'DoSJE NSFDC FAQ',
    },
    {
      param: 'Micro Finance Scheme (via SCAs)',
      val: `Cost <= ${formatINR(config.microCostCeiling)} | Cap ${formatINR(micro?.loanCap ?? 125000)} | ${micro?.annualRate ?? 6.5}% p.a. | ${micro?.tenureMonths ?? 36} mo (${micro?.moratoriumMonths ?? 3} mo moratorium, quarterly)`,
      source: 'official',
      sourceUrl: OFFICIAL_SOURCES.dosjeFaq,
      sourceLabel: 'DoSJE NSFDC FAQ',
    },
    {
      param: 'Aajeevika Micro-Finance Yojana (NBFC-MFI route)',
      val: `${OFFICIAL_SOURCES.nbfcMfiMicroRatePct.toFixed(1)}% p.a. beneficiary rate`,
      source: 'official',
      sourceUrl: OFFICIAL_SOURCES.dosjeFaq,
      sourceLabel: 'DoSJE NSFDC FAQ',
    },
    {
      param: 'Term Loan Scheme',
      val: `Cost <= ${formatINR(config.termCostCeiling)} | Cap ${formatINR(term?.loanCap ?? 4500000)} | ${term?.annualRate ?? 8}% p.a. | ${term?.tenureMonths ?? 84} mo (${term?.moratoriumMonths ?? 6} mo moratorium; 12 mo plantation/construction)`,
      source: 'official',
      sourceUrl: OFFICIAL_SOURCES.dosjeNsfdc,
      sourceLabel: 'DoSJE NSFDC Schemes',
    },
    {
      param: 'Educational Loan Scheme (core terms)',
      val: `Cap ${formatINR(edu?.loanCap ?? 4000000)} or 90% of fee | ${edu?.annualRate ?? 6.5}% p.a. | Repayment up to ${edu?.tenureMonths ?? 144} mo (12 yrs)`,
      source: 'official',
      sourceUrl: OFFICIAL_SOURCES.dosjeNsfdc,
      sourceLabel: 'DoSJE NSFDC Schemes',
    },
    {
      param: 'Educational Loan moratorium default (for EMI preview)',
      val: `${edu?.moratoriumMonths ?? 48} mo (assumes 36 mo course + 12 mo post-course grace; editable)`,
      source: 'assumption',
    },
    {
      param: 'Partner prudential norm — active overdues',
      val: 'No active overdues to NSFDC',
      source: 'official',
      sourceUrl: OFFICIAL_SOURCES.dosjeFaq,
      sourceLabel: 'DoSJE NSFDC FAQ',
    },
    {
      param: 'Partner NPA exclusion cutoff',
      val: `> ${config.partnerMaxNpaPct.toFixed(1)}% NPA`,
      source: config.sourceTags.partnerMaxNpaPct,
    },
    {
      param: 'Affordability EMI/income warning',
      val: `${Math.round(config.affordabilityEmiRatio * 100)}%`,
      source: config.sourceTags.affordabilityEmiRatio,
    },
    {
      param: 'Default moratorium interest mode',
      val: config.defaultMoratoriumMode,
      source: config.sourceTags.defaultMoratoriumMode,
    },
    {
      param: 'Informal moneylender comparison rate',
      val: 'Default 36% p.a. (range 18%–60% p.a., typical village/market credit 24%–60%)',
      source: 'assumption',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('about.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('about.subtitle')}</p>
      </div>

      <section className="hc-surface bento-aurora rounded-[22px] border p-5 space-y-2">
        <h2 className="text-lg font-bold text-slate-900">{t('about.problemTitle')}</h2>
        <p className="text-sm leading-relaxed text-slate-700">{t('about.problemBody')}</p>
      </section>

      <section className="hc-surface bento-white rounded-[22px] border p-5 space-y-2">
        <h2 className="text-lg font-bold text-slate-900">{t('about.howTitle')}</h2>
        <ul className="space-y-1.5 text-sm text-slate-700">
          <li>{t('about.how1')}</li>
          <li>{t('about.how2')}</li>
          <li>{t('about.how3')}</li>
          <li>{t('about.how4')}</li>
          <li>{t('about.how5')}</li>
        </ul>
      </section>

      <section className="hc-surface bento-white rounded-[22px] border p-5 overflow-x-auto space-y-3">
        <h2 className="text-lg font-bold text-slate-900">{t('about.rulesTableTitle')}</h2>
        <table className="w-full min-w-[540px] text-left text-sm">
          <thead>
            <tr className="border-b border-surface-border text-xs uppercase text-slate-500">
              <th className="py-2 pr-3">{t('about.colItem')}</th>
              <th className="py-2 px-3">{t('about.colValue')}</th>
              <th className="py-2 pl-3">{t('about.colSource')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {rows.map((r) => (
              <tr key={r.param}>
                <td className="py-2.5 pr-3 font-semibold text-slate-900">{r.param}</td>
                <td className="py-2.5 px-3 text-slate-700">{r.val}</td>
                <td className="py-2.5 pl-3">
                  <SourceBadge
                    source={r.source}
                    sourceUrl={r.sourceUrl}
                    sourceLabel={r.sourceLabel}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="hc-surface bento-indigo rounded-[22px] border p-5 space-y-2">
          <h2 className="text-base font-bold text-slate-900">{t('about.privacyTitle')}</h2>
          <p className="text-sm text-slate-700">{t('about.privacyBody')}</p>
        </section>
        <section className="hc-surface bento-mint rounded-[22px] border p-5 space-y-2">
          <h2 className="text-base font-bold text-slate-900">{t('about.creditsTitle')}</h2>
          <p className="text-sm text-slate-700">{t('about.creditsBody')}</p>
        </section>
      </div>
    </div>
  );
}
