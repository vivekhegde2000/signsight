import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useTranslation } from 'react-i18next';

import { BlobImage } from '@/components/BlobImage';
import type { BlobRecord } from '@/db/db';
import { useElementSize } from '@/hooks/useElementSize';
import { cn } from '@/lib/cn';
import {
  CORNER_INDICES,
  CORNERS,
  quadsEqual,
  type CornerIndex,
  type Point,
  type Quad,
} from '@/lib/geometry/point';
import { edgeMidpoint, moveCorner, translateQuad } from '@/lib/geometry/quad';

import { Loupe } from './Loupe';

/** Keyboard steps, in screen pixels of the shown photo. */
const KEY_STEP = 1;
const KEY_STEP_LARGE = 10;

/** Step in photo space before the photo has been measured (tests, first frame). */
const FALLBACK_STEP = 0.002;

const ARROWS: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

type Drag =
  | {
      kind: 'corner';
      index: CornerIndex;
      pointerId: number;
      element: Element;
      origin: Quad;
      /** From the pointer to the corner's centre, in CSS pixels, so the corner never jumps. */
      offset: Point;
    }
  | {
      kind: 'board';
      pointerId: number;
      element: Element;
      origin: Quad;
      /** Where the pointer went down, in client pixels. */
      start: Point;
    };

export interface PlacementEditorProps {
  photo: BlobRecord;
  /** The saved corners: always a valid placement. */
  corners: Quad;
  photoAlt: string;
  /** Real size to show on the outline ("8 × 2.5 ft"), if one was entered. */
  sizeLabel: string | null;
  /** Called with the new corners when a drag ends or a key moves a corner. */
  onChange: (corners: Quad) => void;
  /** Text for screen readers (positions after keyboard moves). */
  onAnnounce: (message: string) => void;
}

const percent = (value: number) => `${String(value * 100)}%`;

/**
 * The 4-corner editor (P1-02): the photo with the board's outline, four
 * corner handles and a loupe.
 *
 * - Handles follow mouse, pen and touch through pointer capture; only the
 *   handles and the outline block scrolling, so the page still scrolls when a
 *   finger lands elsewhere on the photo.
 * - Dragging inside the outline moves the whole board.
 * - Every move keeps a valid placement: corners slide along whatever would
 *   fold or flip the board (see `moveCorner`).
 * - Keyboard: arrow keys move the focused corner by a pixel, Shift by ten;
 *   Escape cancels a drag in progress.
 *
 * The corners are kept locally while dragging and handed to `onChange` once,
 * when the drag ends, so a drag is a single change to save.
 */
export function PlacementEditor({
  photo,
  corners,
  photoAlt,
  sizeLabel,
  onChange,
  onAnnounce,
}: PlacementEditorProps) {
  const { t, i18n } = useTranslation();
  const helpId = useId();
  const {
    ref: stageRef,
    element: stageElement,
    width: stageWidth,
    height: stageHeight,
  } = useElementSize<HTMLDivElement>();
  const photoAspect = photo.width / photo.height;

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [live, setLive] = useState<Quad | null>(null);
  const [active, setActive] = useState<CornerIndex | 'board' | null>(null);
  const [keyboardCorner, setKeyboardCorner] = useState<CornerIndex | null>(null);
  const drag = useRef<Drag | null>(null);
  const liveRef = useRef<Quad | null>(null);

  const shown = live ?? corners;

  function showLive(quad: Quad | null): void {
    liveRef.current = quad;
    setLive(quad);
  }

  function finishDrag(commit: boolean): void {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    const final = liveRef.current;
    showLive(null);
    setActive(null);
    if (current.element.hasPointerCapture(current.pointerId)) {
      current.element.releasePointerCapture(current.pointerId);
    }
    if (commit && final && !quadsEqual(final, current.origin, 0)) onChange(final);
  }

  // Escape cancels a drag wherever focus is (a board drag has no focused control).
  const cancelOnEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== 'Escape' || !drag.current) return;
    event.preventDefault();
    event.stopPropagation();
    finishDrag(false);
  });
  const dragging = active !== null;
  useEffect(() => {
    if (!dragging) return undefined;
    window.addEventListener('keydown', cancelOnEscape, true);
    return () => {
      window.removeEventListener('keydown', cancelOnEscape, true);
    };
  }, [dragging]);

  function startDrag(event: ReactPointerEvent<HTMLElement>, target: CornerIndex | 'board'): void {
    // Primary button or first finger only; a second finger does not take over.
    if (event.button !== 0 || drag.current || !stageElement) return;
    event.preventDefault(); // no text selection or native image drag
    event.stopPropagation();

    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    const rect = stageElement.getBoundingClientRect();

    if (target === 'board') {
      drag.current = {
        kind: 'board',
        pointerId: event.pointerId,
        element,
        origin: corners,
        start: { x: event.clientX, y: event.clientY },
      };
    } else {
      element.focus({ preventScroll: true });
      const corner = corners[target];
      drag.current = {
        kind: 'corner',
        index: target,
        pointerId: event.pointerId,
        element,
        origin: corners,
        offset: {
          x: rect.left + corner.x * rect.width - event.clientX,
          y: rect.top + corner.y * rect.height - event.clientY,
        },
      };
    }
    setKeyboardCorner(null);
    setActive(target);
    showLive(corners);
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>): void {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId || !stageElement) return;
    // Measured on every move: cheap, and right even if the page scrolled or resized.
    const rect = stageElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (current.kind === 'board') {
      showLive(
        translateQuad(current.origin, {
          x: (event.clientX - current.start.x) / rect.width,
          y: (event.clientY - current.start.y) / rect.height,
        }),
      );
    } else {
      const target = {
        x: (event.clientX + current.offset.x - rect.left) / rect.width,
        y: (event.clientY + current.offset.y - rect.top) / rect.height,
      };
      showLive(moveCorner(liveRef.current ?? current.origin, current.index, target, photoAspect));
    }
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>, commit: boolean): void {
    if (drag.current?.pointerId === event.pointerId) finishDrag(commit);
  }

  /** The same handlers serve every handle and the board; `data-target` says which was grabbed. */
  const pointerHandlers = {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      const target = event.currentTarget.dataset.target;
      if (target === 'board') startDrag(event, 'board');
      else if (target === '0' || target === '1' || target === '2' || target === '3') {
        startDrag(event, Number(target) as CornerIndex);
      }
    },
    onPointerMove: moveDrag,
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      endDrag(event, true);
    },
    // The browser took the pointer away (a system gesture, a call): undo.
    onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => {
      endDrag(event, false);
    },
    onLostPointerCapture: (event: ReactPointerEvent<HTMLElement>) => {
      endDrag(event, true);
    },
  };

  function positionMessage(index: CornerIndex, quad: Quad): string {
    const format = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 });
    return t('placement.position', {
      corner: t(`placement.corners.${CORNERS[index]}`),
      x: format.format(quad[index].x * 100),
      y: format.format(quad[index].y * 100),
    });
  }

  function handleKeyDown(index: CornerIndex, event: KeyboardEvent<HTMLButtonElement>): void {
    const direction = ARROWS[event.key];
    if (!direction || drag.current || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();

    const pixels = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    const stepX = stageWidth > 0 ? pixels / stageWidth : FALLBACK_STEP * pixels;
    const stepY = stageHeight > 0 ? pixels / stageHeight : FALLBACK_STEP * pixels;
    const point = corners[index];
    const next = moveCorner(
      corners,
      index,
      { x: point.x + direction.x * stepX, y: point.y + direction.y * stepY },
      photoAspect,
    );

    setKeyboardCorner(index);
    if (quadsEqual(next, corners, 0)) return;
    onChange(next);
    onAnnounce(positionMessage(index, next));
  }

  const loupeCorner = typeof active === 'number' ? active : keyboardCorner;
  const outline = shown
    .map(({ x, y }) => `${String(x * stageWidth)},${String(y * stageHeight)}`)
    .join(' ');

  return (
    <div
      ref={stageRef}
      className="placement relative mx-auto select-none"
      style={{
        aspectRatio: `${String(photo.width)} / ${String(photo.height)}`,
        width: `min(100%, calc(var(--stage-max-height) * ${String(photoAspect)}))`,
      }}
    >
      <BlobImage
        record={photo}
        alt={photoAlt}
        className="block size-full rounded-[calc(var(--radius-card)-0.5rem)]"
        onLoad={(event) => {
          setImage(event.currentTarget);
        }}
      />

      {stageWidth > 0 && (
        <>
          {/* Shade the photo outside the board, so the board area stands out.
              Clipped to the photo's rounded corners. */}
          <svg
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 size-full [clip-path:inset(0_round_calc(var(--radius-card)-0.5rem))]',
              'transition-opacity duration-200',
              active === null ? 'opacity-100' : 'opacity-60',
            )}
            viewBox={`0 0 ${String(stageWidth)} ${String(stageHeight)}`}
          >
            <path
              d={`M0 0H${String(stageWidth)}V${String(stageHeight)}H0Z M${outline.replaceAll(' ', 'L')}Z`}
              fillRule="evenodd"
              className="fill-(--mark-shade)"
            />
          </svg>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
            viewBox={`0 0 ${String(stageWidth)} ${String(stageHeight)}`}
          >
            <polygon
              points={outline}
              fill="none"
              className="stroke-(--mark-halo)"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <polygon
              points={outline}
              fill="none"
              className="stroke-(--mark-line) motion-safe:animate-march"
              strokeWidth="2"
              strokeDasharray="8 8"
              strokeLinejoin="round"
            />
          </svg>
        </>
      )}

      {/* Drag inside the outline to move the whole board. A pointer shortcut:
          keyboard users move the corners, which reaches every placement. */}
      <div
        aria-hidden="true"
        data-testid="placement-board"
        className={cn(
          'absolute inset-0 z-10 touch-none',
          active === 'board' ? 'cursor-grabbing' : 'cursor-grab',
        )}
        style={{
          clipPath: `polygon(${shown.map((p) => `${percent(p.x)} ${percent(p.y)}`).join(', ')})`,
        }}
        data-target="board"
        {...pointerHandlers}
      />

      {sizeLabel !== null && (
        <SizeTag corners={shown} label={sizeLabel} stageHeight={stageHeight} />
      )}

      <div role="group" aria-label={t('placement.cornersLabel')}>
        {CORNER_INDICES.map((index) => {
          const point = shown[index];
          const isActive = active === index;
          return (
            <button
              key={CORNERS[index]}
              type="button"
              aria-label={t(`placement.corners.${CORNERS[index]}`)}
              aria-describedby={helpId}
              data-corner={CORNERS[index]}
              className={cn(
                'group absolute z-20 grid size-12 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full',
                isActive ? 'cursor-grabbing' : 'cursor-grab',
              )}
              style={{ left: percent(point.x), top: percent(point.y) }}
              onKeyDown={(event) => {
                handleKeyDown(index, event);
              }}
              onBlur={() => {
                setKeyboardCorner((current) => (current === index ? null : current));
              }}
              data-target={index}
              {...pointerHandlers}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-[1.375rem] place-items-center rounded-full border-[2.5px] border-(--mark-ink)',
                  'shadow-[0_0_0_2px_var(--mark-handle),0_3px_8px_rgb(0_0_0/0.45)]',
                  'transition-[scale,background-color] duration-150 ease-out',
                  isActive
                    ? 'scale-125 bg-(--mark-line)'
                    : 'bg-(--mark-handle) group-hover:scale-110',
                )}
              >
                <span
                  className={cn(
                    'size-2 rounded-full',
                    isActive ? 'bg-(--mark-ink)' : 'bg-(--mark-line)',
                  )}
                />
              </span>
            </button>
          );
        })}
      </div>

      {loupeCorner !== null && stageWidth > 0 && (
        <Loupe
          image={image}
          corners={shown}
          corner={loupeCorner}
          stageWidth={stageWidth}
          stageHeight={stageHeight}
        />
      )}

      <p id={helpId} className="sr-only">
        {t('placement.cornerHelp')}
      </p>
    </div>
  );
}

/** The real size on a tag above the board's top edge, or below it when there is no room. */
function SizeTag({
  corners,
  label,
  stageHeight,
}: {
  corners: Quad;
  label: string;
  stageHeight: number;
}) {
  const top = edgeMidpoint(corners, 0);
  const bottom = edgeMidpoint(corners, 2);
  // Above the board unless the tag would run off the top of the photo.
  // Before the photo is measured, assume there is room.
  const above = stageHeight === 0 || top.y * stageHeight > 44;
  const anchor = above ? top : bottom;

  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute z-10 -translate-x-1/2 rounded-full px-3 py-1 whitespace-nowrap',
        'bg-(--mark-ink) text-xs font-semibold text-(--mark-handle) [font-stretch:110%]',
        'shadow-[0_0_0_1.5px_var(--mark-handle)]',
        above ? '-translate-y-[calc(100%+0.875rem)]' : 'translate-y-3.5',
      )}
      style={{ left: percent(anchor.x), top: percent(anchor.y) }}
    >
      {label}
    </span>
  );
}
