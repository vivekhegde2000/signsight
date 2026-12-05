import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A link to another site. Opens in a new tab safely and tells screen-reader
 * users that it will (WCAG 3.2.5 advisory).
 */
export function ExternalLink({ children, ...props }: Omit<ComponentProps<'a'>, 'target' | 'rel'>) {
  const { t } = useTranslation();
  return (
    <a target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <span className="sr-only"> {t('a11y.opensInNewTab')}</span>
    </a>
  );
}
