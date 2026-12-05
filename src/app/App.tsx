import { useTranslation } from 'react-i18next';

import { WelcomePage } from '@/features/welcome/WelcomePage';

import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { useTheme } from './theme';

export function App() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-full bg-ink px-4 py-2 font-semibold text-canvas transition-transform focus-visible:translate-y-0"
      >
        {t('a11y.skipToContent')}
      </a>

      <SiteHeader theme={theme} onThemeChange={setTheme} />

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <WelcomePage theme={theme} />
      </main>

      <SiteFooter />
    </div>
  );
}
