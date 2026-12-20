import { useTranslation } from 'react-i18next';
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

  const rows = [
    {
      param: 'Annual family income limit',
      val: `<= ${formatINR(config.incomeLimitAnnual)}`,
      source: config.sourceTags.incomeLimitAnnual,
    },
    {
      param: 'Loan share / Borrower margin',
      val: `Up to ${Math.round(config.maxLoanShare * 100)}% loan / >= ${Math.round(config.minMarginShare * 100)}% margin`,
      source: config.sourceTags.maxLoanShare,
    },
    {
      param: 'Micro Finance Scheme',
      val: `Cost <= ${formatINR(config.microCostCeiling)} | Cap ${formatINR(micro?.loanCap ?? 125000)} | ${micro?.annualRate ?? 6.5}% | ${micro?.tenureMonths ?? 36} mo (${micro?.moratoriumMonths ?? 3} mo moratorium)`,
      source: 'official' as const,
    },
    {
      param: 'Term Loan Scheme',
      val: `Cost <= ${formatINR(config.termCostCeiling)} | Cap ${formatINR(term?.loanCap ?? 4500000)} | ${term?.annualRate ?? 8}% | ${term?.tenureMonths ?? 84} mo (${term?.moratoriumMonths ?? 6} mo moratorium)`,
      source: 'official' as const,
    },
    {
      param: 'Educational Loan Scheme',
      val: `${edu?.annualRate ?? 7.5}% (range 6.5%–15%) | ${edu?.tenureMonths ?? 84} mo (${edu?.moratoriumMonths ?? 6} mo moratorium) | Cap ${formatINR(edu?.loanCap ?? 1500000)}`,
      source: 'assumption' as const,
    },
    {
      param: 'Affordability EMI/income warning',
      val: `${Math.round(config.affordabilityEmiRatio * 100)}%`,
      source: config.sourceTags.affordabilityEmiRatio,
    },
    {
      param: 'Partner NPA exclusion cutoff',
      val: `> ${config.partnerMaxNpaPct.toFixed(1)}% or hasOverdues`,
      source: config.sourceTags.partnerMaxNpaPct,
    },
    {
      param: 'Default moratorium interest mode',
      val: config.defaultMoratoriumMode,
      source: config.sourceTags.defaultMoratoriumMode,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{t('about.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('about.subtitle')}</p>
      </div>

      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-2">
        <h2 className="text-lg font-bold text-slate-900">{t('about.problemTitle')}</h2>
        <p className="text-sm leading-relaxed text-slate-700">{t('about.problemBody')}</p>
      </section>

      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-2">
        <h2 className="text-lg font-bold text-slate-900">{t('about.howTitle')}</h2>
        <ul className="space-y-1.5 text-sm text-slate-700">
          <li>{t('about.how1')}</li>
          <li>{t('about.how2')}</li>
          <li>{t('about.how3')}</li>
          <li>{t('about.how4')}</li>
          <li>{t('about.how5')}</li>
        </ul>
      </section>

      <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 overflow-x-auto space-y-3">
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
                  <SourceBadge source={r.source} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-2">
          <h2 className="text-base font-bold text-slate-900">{t('about.privacyTitle')}</h2>
          <p className="text-sm text-slate-700">{t('about.privacyBody')}</p>
        </section>
        <section className="hc-surface rounded-2xl border border-surface-border bg-white p-5 space-y-2">
          <h2 className="text-base font-bold text-slate-900">{t('about.creditsTitle')}</h2>
          <p className="text-sm text-slate-700">{t('about.creditsBody')}</p>
        </section>
      </div>
    </div>
  );
}
