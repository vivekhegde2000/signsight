import { ArrowLeft, ImageOff, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import { StatusScreen } from '@/components/StatusScreen';
import { Button } from '@/components/ui/button';
import { PlacementStep } from '@/features/placement/PlacementStep';
import { usePageTitle } from '@/hooks/usePageTitle';
import type { Board, Project } from '@/lib/project/model';
import { updateBoard } from '@/lib/project/placement';
import { useProjectEditor, type SaveStatus } from '@/store/projectEditor';

import { BoardNameField } from './BoardNameField';
import { SaveIndicator } from './SaveIndicator';
import { StepRail } from './StepRail';

/** The workspace for one board: `/projects/:projectId`. */
export function ProjectPage() {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const project = useProjectEditor((state) => state.project);
  const loadStatus = useProjectEditor((state) => state.loadStatus);
  const saveStatus = useProjectEditor((state) => state.saveStatus);
  const open = useProjectEditor((state) => state.open);
  const close = useProjectEditor((state) => state.close);
  const flush = useProjectEditor((state) => state.flush);
  const update = useProjectEditor((state) => state.update);

  useEffect(() => {
    void open(projectId);

    // Phones may kill a hidden tab without warning, so save the moment the
    // page is hidden instead of waiting for the auto-save delay.
    function saveNow(): void {
      void flush();
    }
    function handleVisibilityChange(): void {
      if (document.visibilityState === 'hidden') saveNow();
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', saveNow);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', saveNow);
      void close();
    };
  }, [projectId, open, close, flush]);

  // The editor may hold the previous board for a moment after the URL changes.
  const current = project?.id === projectId ? project : null;

  usePageTitle(
    current
      ? t('pageTitle.board', { name: current.name })
      : loadStatus === 'not-found'
        ? t('pageTitle.notFound')
        : t('pageTitle.home'),
  );

  if (loadStatus === 'not-found') {
    return (
      <StatusScreen
        icon={ImageOff}
        title={t('workspace.missingTitle')}
        body={t('workspace.missingBody')}
      >
        <Button asChild size="lg">
          <Link to="/">{t('common.backHome')}</Link>
        </Button>
      </StatusScreen>
    );
  }

  if (loadStatus === 'error' || current?.boards.length === 0) {
    return (
      <StatusScreen
        icon={TriangleAlert}
        title={t('workspace.errorTitle')}
        body={t('workspace.errorBody')}
      >
        <Button
          size="lg"
          onClick={() => {
            window.location.reload();
          }}
        >
          {t('appError.reload')}
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/">{t('common.backHome')}</Link>
        </Button>
      </StatusScreen>
    );
  }

  if (!current) return <WorkspaceLoading />;

  return (
    <Workspace
      project={current}
      saveStatus={saveStatus}
      onRename={(name) => {
        update((editing) => ({ ...editing, name }));
      }}
      onChangeBoard={(boardId, change) => {
        update((editing) => updateBoard(editing, boardId, change));
      }}
    />
  );
}

interface WorkspaceProps {
  project: Project;
  saveStatus: SaveStatus;
  onRename: (name: string) => void;
  onChangeBoard: (boardId: string, change: (board: Board) => Board) => void;
}

function Workspace({ project, saveStatus, onRename, onChangeBoard }: WorkspaceProps) {
  const { t } = useTranslation();
  // Phase 1 has exactly one board per photo (P2-06 adds more); the page
  // shows an error screen for a project without one.
  const [board] = project.boards;

  return (
    <div className="mx-auto w-full max-w-7xl px-5 pt-2 pb-20 sm:px-8">
      <h1 className="sr-only">{project.name}</h1>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Link
          to="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-full px-2 font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="size-4.5" />
          {t('workspace.back')}
        </Link>
        <SaveIndicator status={saveStatus} />
      </div>

      <div className="mt-3 max-w-3xl">
        <BoardNameField name={project.name} onChange={onRename} />
      </div>

      <div className="mt-8 max-w-3xl sm:mt-10">
        <StepRail />
      </div>

      {board && (
        <PlacementStep
          projectName={project.name}
          photoId={project.photoId}
          board={board}
          onChangeBoard={(change) => {
            onChangeBoard(board.id, change);
          }}
        />
      )}
    </div>
  );
}

function WorkspaceLoading() {
  const { t } = useTranslation();

  return (
    <div role="status" className="mx-auto w-full max-w-7xl px-5 pt-16 pb-20 sm:px-8">
      <span className="sr-only">{t('workspace.loading')}</span>
      <div aria-hidden="true" className="motion-safe:animate-shimmer">
        <div className="h-12 w-2/3 max-w-md rounded-xl bg-surface-sunk" />
        <div className="mt-10 aspect-[4/3] max-h-[60dvh] w-full max-w-3xl rounded-[var(--radius-card)] bg-surface-sunk" />
      </div>
    </div>
  );
}
