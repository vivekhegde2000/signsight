import { SignpostBig } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { StatusScreen } from '@/components/StatusScreen';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/hooks/usePageTitle';

export function NotFoundPage() {
  const { t } = useTranslation();
  usePageTitle(t('pageTitle.notFound'));

  return (
    <StatusScreen icon={SignpostBig} title={t('notFound.title')} body={t('notFound.body')}>
      <Button asChild size="lg">
        <Link to="/">{t('common.backHome')}</Link>
      </Button>
    </StatusScreen>
  );
}
