import { useTranslation } from 'react-i18next';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { useLastPresent } from '@/hooks/useLastPresent';
import type { Project } from '@/lib/project/model';

interface DeleteProjectDialogProps {
  /** The board to delete; `null` keeps the dialog closed. */
  project: Project | null;
  onClose: () => void;
  onConfirm: (project: Project) => void;
  /** Where focus goes after closing: the deleted card no longer exists. */
  onCloseAutoFocus: (event: Event) => void;
}

export function DeleteProjectDialog({
  project,
  onClose,
  onConfirm,
  onCloseAutoFocus,
}: DeleteProjectDialogProps) {
  const { t } = useTranslation();
  // Keep the name on screen while the dialog animates out.
  const shown = useLastPresent(project);

  return (
    <AlertDialog
      open={project !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogTitle>
          {t('projects.deleteDialog.title', { name: shown?.name ?? '' })}
        </AlertDialogTitle>
        <AlertDialogDescription>{t('projects.deleteDialog.description')}</AlertDialogDescription>
        <DialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline">{t('common.cancel')}</Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              onClick={() => {
                if (project) onConfirm(project);
              }}
            >
              {t('projects.deleteDialog.confirm')}
            </Button>
          </AlertDialogAction>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
