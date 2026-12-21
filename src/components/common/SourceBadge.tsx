import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { RuleSourceTag } from '../../engine/types';

interface SourceBadgeProps {
  source: RuleSourceTag;
  sourceUrl?: string;
  sourceLabel?: string;
}

export function SourceBadge({ source, sourceUrl, sourceLabel }: SourceBadgeProps) {
  const { t } = useTranslation();
  if (source === 'official') {
    if (sourceUrl) {
      const titleText = sourceLabel
        ? `${t('app.officialTag')} — ${sourceLabel}`
        : t('app.officialTag');
      return (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={titleText}
          aria-label={titleText}
          className="inline-flex items-center gap-1 rounded-[6px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 transition-colors hover:border-emerald-400 hover:bg-emerald-100"
        >
          <span>{t('app.officialTag')}</span>
          <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        </a>
      );
    }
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
