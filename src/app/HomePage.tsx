import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { projectsRepository } from '@/db/projects';
import { NewBoardDialog } from '@/features/projects/NewBoardDialog';
import { projectPath } from '@/features/projects/paths';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { WelcomePage } from '@/features/welcome/WelcomePage';
import { usePageTitle } from '@/hooks/usePageTitle';
import type { Project } from '@/lib/project/model';
import { showToast } from '@/store/toasts';

import { PageLoading } from './PageLoading';
import { useTheme } from './theme';

/**
 * `/`: the introduction until the first board exists, then the list of boards.
 * Both lead to the same "start with a photo" dialog.
 */
export function HomePage() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  // `undefined` while the first read is running. Kept live, so a board made or
  // deleted in another tab shows up here too.
  const projects = useLiveQuery(() => projectsRepository.list(), []);

  usePageTitle(t('pageTitle.home'));

  const handleCreated = useCallback(
    (project: Project) => {
      showToast(t('projects.toast.created'), 'success');
      void navigate(projectPath(project.id));
    },
    [navigate, t],
  );

  const openNewBoard = useCallback(() => {
    setNewBoardOpen(true);
  }, []);

  // Deleting the last board swaps the list (and whatever had focus in it) for
  // the introduction. Put focus on the new content instead of losing it.
  const count = projects?.length;
  const previousCount = useRef(count);
  useEffect(() => {
    const hadBoards = previousCount.current !== undefined && previousCount.current > 0;
    previousCount.current = count;
    if (hadBoards && count === 0) {
      document.getElementById('main')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [count]);

  if (projects === undefined) return <PageLoading />;

  return (
    <>
      {projects.length === 0 ? (
        <WelcomePage theme={theme} onStart={openNewBoard} />
      ) : (
        <ProjectsPage projects={projects} onNewBoard={openNewBoard} />
      )}
      <NewBoardDialog
        open={newBoardOpen}
        onOpenChange={setNewBoardOpen}
        onCreated={handleCreated}
      />
    </>
  );
}
