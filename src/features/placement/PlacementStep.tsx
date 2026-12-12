import {
  ImageOff,
  Keyboard,
  Move,
  PenLine,
  RotateCcw,
  ScanSearch,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { BlobRecord } from '@/db/db';
import { useBlobRecord } from '@/hooks/useBlobRecord';
import { cn } from '@/lib/cn';
import { formatDimensions, formatFileSize } from '@/lib/format';
import type { Quad } from '@/lib/geometry/point';
import type { Board } from '@/lib/project/model';
import {
  boardAspect,
  isDefaultPlacement,
  placeBoard,
  resetPlacement,
  resizeBoard,
  usableCorners,
} from '@/lib/project/placement';
import { formatLength, formatNumber } from '@/lib/units/length';

import { BoardSizeForm } from './BoardSizeForm';
import { PlacementEditor } from './PlacementEditor';

const TIPS = [
  { key: 'loupe', icon: ScanSearch, className: '' },
  { key: 'move', icon: Move, className: '' },
  // Arrow keys are for keyboards; phones and tablets do not need this tip.
  { key: 'keys', icon: Keyboard, className: 'pointer-coarse:hidden' },
] as const satisfies readonly { key: string; icon: LucideIcon; className: string }[];

interface PlacementStepProps {
  projectName: string;
  photoId: string;
  board: Board;
  /** Apply a change to this board; it is saved automatically. */
  onChangeBoard: (change: (board: Board) => Board) => void;
}

/**
 * Step 2 of the flow (P1-02, P1-03): mark where the board goes on the photo,
 * and optionally give its real size.
 *
 * Phones show the instructions, the photo, then the tools, top to bottom.
 * Wide screens put the photo on the left, with the instructions and tools
 * beside it.
 */
export function PlacementStep({ projectName, photoId, board, onChangeBoard }: PlacementStepProps) {
  const photo = useBlobRecord(photoId);
  // Polite announcements for screen readers: corner positions, reset.
  const [announcement, setAnnouncement] = useState('');

  return (
    <div
      className={cn(
        'mt-8 grid items-start gap-x-10 gap-y-6 sm:mt-10',
        "[grid-template-areas:'intro'_'stage'_'tools']",
        "lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'stage_intro'_'stage_tools']",
      )}
    >
      <Intro />

      {photo === undefined ? (
        <StageLoading />
      ) : photo === null ? (
        <PhotoMissing />
      ) : (
        <PlacementArea
          photo={photo}
          projectName={projectName}
          board={board}
          onChangeBoard={onChangeBoard}
          onAnnounce={setAnnouncement}
        />
      )}

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function Intro() {
  const { t } = useTranslation();

  return (
    <div className="[grid-area:intro]">
      <p className="font-label text-accent-text">{t('placement.kicker')}</p>
      <h2 className="mt-2 text-[clamp(1.75rem,4vw,2.25rem)] font-display text-balance">
        {t('placement.title')}
      </h2>
      <p className="mt-3 leading-relaxed text-pretty text-ink-muted">{t('placement.body')}</p>
      <ul className="mt-4 grid gap-2.5">
        {TIPS.map(({ key, icon: Icon, className }) => (
          <li
            key={key}
            className={cn('flex items-start gap-3 text-[0.9375rem] leading-snug', className)}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-sunk text-accent-text">
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.9} />
            </span>
            <span className="pt-0.5">{t(`placement.tips.${key}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface PlacementAreaProps {
  photo: BlobRecord;
  projectName: string;
  board: Board;
  onChangeBoard: (change: (board: Board) => Board) => void;
  onAnnounce: (message: string) => void;
}

function PlacementArea({
  photo,
  projectName,
  board,
  onChangeBoard,
  onAnnounce,
}: PlacementAreaProps) {
  const { t, i18n } = useTranslation();
  const photoAspect = photo.width / photo.height;
  const corners = usableCorners(board.corners, photoAspect);
  const atStart = isDefaultPlacement(corners);
  const { realSize } = board;

  function place(next: Quad): void {
    onChangeBoard((current) => placeBoard(current, next, photoAspect));
  }

  function reset(): void {
    if (atStart) return;
    onChangeBoard((current) => resetPlacement(current, photoAspect));
    onAnnounce(t('placement.resetDone'));
  }

  const sizeLabel = realSize
    ? t('boardSize.tag', {
        width: formatNumber(realSize.width, i18n.language),
        height: formatLength(realSize.height, realSize.unit, i18n.language),
      })
    : null;

  return (
    <>
      <figure className="[--stage-max-height:62dvh] [grid-area:stage] lg:[--stage-max-height:72dvh]">
        <div className="relative rounded-[var(--radius-card)] border border-line bg-surface p-2.5 shadow-card sm:p-3">
          <div className="rounded-[calc(var(--radius-card)-0.5rem)] bg-surface-sunk">
            <PlacementEditor
              photo={photo}
              corners={corners}
              photoAlt={t('workspace.photoAlt', { name: projectName })}
              sizeLabel={sizeLabel}
              onChange={place}
              onAnnounce={onAnnounce}
            />
          </div>
          <span
            aria-hidden="true"
            className="absolute -top-3 left-10 h-6 w-20 -rotate-6 rounded-sm bg-marigold/70 mix-blend-multiply night:bg-marigold/40 night:mix-blend-normal"
          />
        </div>
        <figcaption className="mt-4 text-sm text-ink-muted">
          {t('workspace.photoInfo', {
            dimensions: formatDimensions(photo.width, photo.height, i18n.language),
            size: formatFileSize(photo.bytes.byteLength, i18n.language),
          })}
        </figcaption>
      </figure>

      <div className="grid gap-4 [grid-area:tools]">
        <div className="rounded-[var(--radius-card)] border border-line bg-surface-sunk/60 p-5 sm:p-6">
          <Button
            variant="outline"
            size="sm"
            aria-disabled={atStart || undefined}
            onClick={reset}
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:border-line-strong aria-disabled:hover:bg-transparent"
          >
            <RotateCcw aria-hidden="true" />
            {t('placement.reset')}
          </Button>

          <hr className="my-5 border-line" />

          <BoardSizeForm
            realSize={realSize}
            estimatedAspect={boardAspect({ corners }, photoAspect)}
            cornersPlaced={!atStart}
            onChange={(size) => {
              onChangeBoard((current) => resizeBoard(current, size, photoAspect));
            }}
          />
        </div>

        <p className="flex items-center gap-3 px-1 text-sm text-ink-muted">
          <span className="grid size-8 shrink-0 place-items-center rounded-full border border-dashed border-line-strong">
            <PenLine aria-hidden="true" className="size-4" />
          </span>
          {t('placement.next')}
        </p>
      </div>
    </>
  );
}

function StageLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" className="[grid-area:stage]">
      <span className="sr-only">{t('placement.loading')}</span>
      <div
        aria-hidden="true"
        className="aspect-[4/3] w-full rounded-[var(--radius-card)] bg-surface-sunk motion-safe:animate-shimmer"
      />
    </div>
  );
}

function PhotoMissing() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface-sunk/60 px-6 py-14 text-center [grid-area:stage]">
      <ImageOff aria-hidden="true" className="size-9 text-accent-text" strokeWidth={1.75} />
      <h3 className="mt-4 text-xl font-bold [font-stretch:92%]">
        {t('placement.photoMissingTitle')}
      </h3>
      <p className="mt-2 max-w-md text-pretty text-ink-muted">{t('placement.photoMissingBody')}</p>
    </div>
  );
}
