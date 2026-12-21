import { useTranslation } from 'react-i18next';
import type { RuleSourceTag } from '../../engine/types';

export function SourceBadge({ source }: { source: RuleSourceTag }) {
  const { t } = useTranslation();
  if (source === 'official') {
    return (
      <span className="inline-flex items-center rounded-[6px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
        {t('app.officialTag')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[6px] border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
      {t('app.assumptionTag')}
    </span>
  );
}
