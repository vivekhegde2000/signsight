import { TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';

import { StatusScreen } from '@/components/StatusScreen';
import { Button } from '@/components/ui/button';
import { isStorageUnavailableError } from '@/db/storage';
import { cn } from '@/lib/cn';

/**
 * Shown when a screen throws while rendering or loading. `standalone` is for
 * the outermost boundary, where the app layout itself is not on screen.
 */
export function AppErrorScreen({ standalone = false }: { standalone?: boolean }) {
  const { t } = useTranslation();
  const error = useRouteError();

  useEffect(() => {
    console.error('SignSight: a screen failed to render', error);
  }, [error]);

  return (
    <StatusScreen
      icon={TriangleAlert}
      title={t('appError.title')}
      body={isStorageUnavailableError(error) ? t('appError.storageBody') : t('appError.body')}
      className={cn(standalone && 'min-h-dvh justify-center')}
    >
      <Button
        size="lg"
        onClick={() => {
          window.location.reload();
        }}
      >
        {t('appError.reload')}
      </Button>
    </StatusScreen>
  );
}
