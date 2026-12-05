import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';

import { Toaster } from '@/components/ui/toaster';

import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { useTheme } from './theme';

/** The frame around every screen: skip link, header, main landmark, footer, toasts. */
export function AppLayout() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  // A client-side navigation does not move focus the way a page load does, so
  // keyboard and screen-reader users would be left on a link that is gone.
  // Move focus to the new screen. (Not on first load, and not for #anchors.)
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-full bg-ink px-4 py-2 font-semibold text-canvas transition-transform focus-visible:translate-y-0"
      >
        {t('a11y.skipToContent')}
      </a>

      <SiteHeader theme={theme} onThemeChange={setTheme} />

      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Outlet />
      </main>

      <SiteFooter />
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
