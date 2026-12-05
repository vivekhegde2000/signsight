import { HardDrive, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { projectsRepository } from '@/db/projects';
import { isQuotaExceededError } from '@/db/storage';
import { useNow } from '@/hooks/useNow';
import { usePageTitle } from '@/hooks/usePageTitle';
import { normalizeProjectName, type Project } from '@/lib/project/model';
import { showToast } from '@/store/toasts';

import { DeleteProjectDialog } from './DeleteProjectDialog';
import { ProjectCard } from './ProjectCard';
import { RenameProjectDialog } from './RenameProjectDialog';

interface ProjectsPageProps {
  /** Boards on this device, most recently changed first. Never empty. */
  projects: Project[];
  onNewBoard: () => void;
}

/** Home screen once there is at least one board: the list, and the way to start another. */
export function ProjectsPage({ projects, onNewBoard }: ProjectsPageProps) {
  const { t } = useTranslation();
  const now = useNow();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const deleteConfirmed = useRef(false);
  const [renaming, setRenaming] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  usePageTitle(t('pageTitle.boards'));

  function reportFailure(error: unknown): void {
    console.error('SignSight: a board action failed', error);
    showToast(
      isQuotaExceededError(error) ? t('projects.toast.storageFull') : t('projects.toast.failed'),
      'error',
    );
  }

  async function handleRename(project: Project, name: string): Promise<void> {
    try {
      await projectsRepository.rename(project.id, name);
      showToast(t('projects.toast.renamed'), 'success');
    } catch (error) {
      reportFailure(error);
    }
  }

  async function handleDuplicate(project: Project): Promise<void> {
    try {
      const name = normalizeProjectName(
        t('projects.copyName', { name: project.name }),
        project.name,
      );
      await projectsRepository.duplicate(project.id, name);
      showToast(t('projects.toast.duplicated'), 'success');
    } catch (error) {
      reportFailure(error);
    }
  }

  async function handleDelete(project: Project): Promise<void> {
    deleteConfirmed.current = true;
    try {
      await projectsRepository.remove(project.id);
      showToast(t('projects.toast.deleted'), 'success');
    } catch (error) {
      reportFailure(error);
    }
  }

  return (
    <section
      aria-labelledby="boards-title"
      className="mx-auto w-full max-w-7xl px-5 pt-6 pb-20 sm:px-8 lg:pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <div>
          <h1
            id="boards-title"
            ref={headingRef}
            tabIndex={-1}
            className="text-[clamp(2.6rem,6vw,4.25rem)] font-display outline-none"
          >
            {t('projects.title')}
          </h1>
          <p className="mt-2 text-ink-muted">{t('projects.count', { count: projects.length })}</p>
        </div>
        <Button size="lg" onClick={onNewBoard} className="max-sm:w-full">
          <Plus aria-hidden="true" strokeWidth={2.6} />
          {t('projects.new')}
        </Button>
      </div>

      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            now={now}
            onRename={setRenaming}
            onDuplicate={(target) => {
              void handleDuplicate(target);
            }}
            onDelete={setDeleting}
          />
        ))}
      </ul>

      <p className="mt-12 flex items-center gap-2.5 text-sm text-ink-muted">
        <HardDrive aria-hidden="true" className="size-4.5 shrink-0" />
        {t('projects.storageNote')}
      </p>

      <RenameProjectDialog
        project={renaming}
        onClose={() => {
          setRenaming(null);
        }}
        onRename={handleRename}
      />
      <DeleteProjectDialog
        project={deleting}
        onClose={() => {
          setDeleting(null);
        }}
        onConfirm={(project) => {
          void handleDelete(project);
        }}
        onCloseAutoFocus={(event) => {
          // After a delete the card (and its menu button) is gone, so send focus
          // to the page heading instead of losing it to <body>.
          if (!deleteConfirmed.current) return;
          deleteConfirmed.current = false;
          event.preventDefault();
          headingRef.current?.focus();
        }}
      />
    </section>
  );
}
