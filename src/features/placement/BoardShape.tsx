import { useId } from 'react';

/** Drawing area, in SVG units. */
const VIEW_WIDTH = 260;
const VIEW_HEIGHT = 118;
/** Largest board rectangle that leaves room for the dimension lines and labels. */
const MAX_BOARD_WIDTH = 172;
const MAX_BOARD_HEIGHT = 66;
const BOARD_CENTRE = { x: 102, y: 66 };
/** Gap between the board and a dimension line, and the tick size. */
const OFFSET = 12;
const TICK = 5;

interface BoardShapeProps {
  /** Width ÷ height. */
  aspect: number;
  /** Accessible description, such as "Board shape: 3.2 : 1". */
  label: string;
  /** Written on the dimension lines when a real size is known ("8 ft", "2.5 ft"). */
  widthLabel?: string | undefined;
  heightLabel?: string | undefined;
}

/**
 * The board's shape drawn like a workshop sketch: a painted panel with
 * dimension lines along its top and right side, as a sign maker would mark
 * them before cutting.
 */
export function BoardShape({ aspect, label, widthLabel, heightLabel }: BoardShapeProps) {
  const titleId = useId();
  const fitsWidth = aspect >= MAX_BOARD_WIDTH / MAX_BOARD_HEIGHT;
  const width = fitsWidth ? MAX_BOARD_WIDTH : MAX_BOARD_HEIGHT * aspect;
  const height = fitsWidth ? MAX_BOARD_WIDTH / aspect : MAX_BOARD_HEIGHT;
  const left = BOARD_CENTRE.x - width / 2;
  const top = BOARD_CENTRE.y - height / 2;
  const right = left + width;
  const bottom = top + height;
  const lineY = top - OFFSET;
  const lineX = right + OFFSET;
  const inset = Math.min(5, width / 6, height / 6);

  return (
    <svg
      role="img"
      aria-labelledby={titleId}
      viewBox={`0 0 ${String(VIEW_WIDTH)} ${String(VIEW_HEIGHT)}`}
      className="block h-auto w-full max-w-[17rem]"
    >
      <title id={titleId}>{label}</title>

      {/* The board, with a painted inner border like the welcome scene's sign. */}
      <rect
        x={left}
        y={top}
        width={width}
        height={height}
        rx={Math.min(4, height / 4)}
        className="fill-accent stroke-ink"
        strokeWidth="1.5"
      />
      {inset >= 2 && (
        <rect
          x={left + inset}
          y={top + inset}
          width={width - inset * 2}
          height={height - inset * 2}
          rx="1.5"
          fill="none"
          className="stroke-marigold"
          strokeWidth="1.2"
          opacity="0.9"
        />
      )}

      <g className="stroke-ink-muted" strokeWidth="1.2" strokeLinecap="round" fill="none">
        {/* Width: a line above the board with end ticks and extension lines. */}
        <path d={`M${String(left)} ${String(lineY)}H${String(right)}`} />
        <path d={`M${String(left)} ${String(lineY - TICK)}V${String(top - 3)}`} />
        <path d={`M${String(right)} ${String(lineY - TICK)}V${String(top - 3)}`} />
        {/* Height: a line to the right of the board. */}
        <path d={`M${String(lineX)} ${String(top)}V${String(bottom)}`} />
        <path d={`M${String(right + 3)} ${String(top)}H${String(lineX + TICK)}`} />
        <path d={`M${String(right + 3)} ${String(bottom)}H${String(lineX + TICK)}`} />
      </g>

      <g className="fill-ink text-[11px] font-semibold [font-stretch:108%]">
        {widthLabel && (
          <text x={BOARD_CENTRE.x} y={lineY - 6} textAnchor="middle">
            {widthLabel}
          </text>
        )}
        {heightLabel && (
          <text x={lineX + 8} y={BOARD_CENTRE.y + 4}>
            {heightLabel}
          </text>
        )}
      </g>
    </svg>
  );
}
