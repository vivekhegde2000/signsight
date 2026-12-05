import { useId, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useLastPresent } from '@/hooks/useLastPresent';
import { normalizeProjectName, PROJECT_NAME_MAX_LENGTH, type Project } from '@/lib/project/model';

interface RenameProjectDialogProps {
  /** The board to rename; `null` keeps the dialog closed. */
  project: Project | null;
  onClose: () => void;
  onRename: (project: Project, name: string) => Promise<void>;
}

export function RenameProjectDialog({ project, onClose, onRename }: RenameProjectDialogProps) {
  const { t } = useTranslation();
  // Keep the form on screen while the dialog animates out.
  const shown = useLastPresent(project);

  return (
    <Dialog
      open={project !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent closeLabel={t('common.close')}>
        <DialogHeader>
          <DialogTitle>{t('projects.renameDialog.title')}</DialogTitle>
          <DialogDescription>{t('projects.renameDialog.description')}</DialogDescription>
        </DialogHeader>
        {/* Keyed so the field starts from the current name each time a board is chosen. */}
        {shown && (
          <RenameForm key={shown.id} project={shown} onClose={onClose} onRename={onRename} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RenameForm({
  project,
  onClose,
  onRename,
}: {
  project: Project;
  onClose: () => void;
  onRename: (project: Project, name: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const inputId = useId();
  const errorId = useId();
  const [value, setValue] = useState(project.name);
  const [showError, setShowError] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const name = normalizeProjectName(value, '');
    if (name === '') {
      setShowError(true);
      return;
    }
    if (name === project.name) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      await onRename(project, name);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      noValidate
      className="mt-6"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <label htmlFor={inputId} className="mb-2 block text-sm font-semibold">
        {t('projects.renameDialog.label')}
      </label>
      <Input
        id={inputId}
        value={value}
        maxLength={PROJECT_NAME_MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="done"
        aria-invalid={showError || undefined}
        aria-describedby={showError ? errorId : undefined}
        onChange={(event) => {
          setValue(event.target.value);
          setShowError(false);
        }}
        onFocus={(event) => {
          event.target.select();
        }}
      />
      {showError && (
        <p id={errorId} role="alert" className="mt-2 text-sm font-medium text-accent-text">
          {t('projects.renameDialog.empty')}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={saving}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
