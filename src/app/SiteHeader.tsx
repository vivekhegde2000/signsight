import { Moon, Sun } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Logo } from '@/components/brand/Logo';
import { Switch } from '@/components/ui/switch';
import type { Theme } from '@/lib/theme';

interface SiteHeaderProps {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
}

export function SiteHeader({ theme, onThemeChange }: SiteHeaderProps) {
  const { t } = useTranslation();
  const switchId = useId();
  const descriptionId = useId();
  const isNight = theme === 'night';

  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link to="/" aria-label={t('a11y.home')} className="rounded-md">
        <Logo />
      </Link>

      <div className="flex items-center gap-2.5">
        <label htmlFor={switchId} className="text-sm font-semibold select-none">
          {t('theme.label')}
        </label>
        <Switch
          id={switchId}
          checked={isNight}
          onCheckedChange={(checked) => {
            onThemeChange(checked ? 'night' : 'day');
          }}
          aria-describedby={descriptionId}
          thumb={isNight ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        />
        <span id={descriptionId} className="sr-only">
          {t('theme.description')}
        </span>
      </div>
    </header>
  );
}
