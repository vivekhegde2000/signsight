import { useTranslation } from 'react-i18next';

/**
 * Placeholder while a screen or its data loads. Deliberately empty to look at:
 * local reads finish in a few milliseconds, and a spinner would only flash.
 * It still holds the page height (so the footer does not jump) and tells
 * screen readers what is happening.
 */
export function PageLoading() {
  const { t } = useTranslation();

  return (
    <div role="status" className="min-h-[70dvh]">
      <span className="sr-only">{t('a11y.loading')}</span>
    </div>
  );
}
