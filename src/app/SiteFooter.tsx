import { useTranslation } from 'react-i18next';

import { LogoMark } from '@/components/brand/Logo';

export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 text-sm text-ink-muted sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <LogoMark className="mt-0.5 size-6 shrink-0" />
          <p className="max-w-md leading-relaxed">{t('footer.madeFor')}</p>
        </div>
        <div className="flex flex-col gap-1 md:items-end">
          <p className="font-semibold text-ink">{t('footer.privacy')}</p>
          <p>{t('footer.version', { version: __APP_VERSION__ })}</p>
        </div>
      </div>
    </footer>
  );
}
