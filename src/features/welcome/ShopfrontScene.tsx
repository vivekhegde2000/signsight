import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import type { Theme } from '@/lib/theme';

/*
 * An illustrated shopfront that previews the product: a new board marked out with
 * the four placement handles, which lights up like a glow sign box at night.
 * All colours come from CSS variables on `.scene` (see styles/index.css), so the
 * day/night switch cross-fades the whole picture.
 */

/** Sample board content. It is example artwork, not interface copy, so it is not translated. */
const SAMPLE_BOARD = {
  name: 'LAKSHMI STORES',
  nameKannada: 'ಲಕ್ಷ್ಮಿ ಸ್ಟೋರ್ಸ್',
} as const;

/** The board's affine placement: design rect 400 × 88 mapped onto the wall in slight perspective. */
const BOARD = { width: 400, height: 88, transform: 'matrix(1.02 0.02 0 1.0227 96 160)' } as const;
const CORNERS = [
  [96, 160],
  [504, 168],
  [504, 258],
  [96, 250],
] as const;

/** Deterministic pseudo-random numbers so the shelf artwork is identical on every render. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const PACKET_COLOURS = ['--board-bg', '--board-sub', '--shutter-panel', '--board-text', '--pot'];

const SHELF_PACKETS = (() => {
  const random = seededRandom(7);
  const shelves = [330, 364, 398];
  return shelves.flatMap((shelfY, shelf) => {
    const packets: { x: number; y: number; w: number; h: number; colour: string }[] = [];
    let x = 128 + shelf * 6;
    while (x < 466) {
      const w = 9 + Math.round(random() * 14);
      const h = 14 + Math.round(random() * 12);
      packets.push({
        x,
        y: shelfY - h,
        w,
        h,
        colour: PACKET_COLOURS[Math.floor(random() * PACKET_COLOURS.length)] ?? '--board-bg',
      });
      x += w + 3 + Math.round(random() * 5);
    }
    return packets;
  });
})();

/** Marigold garland (toran) along a quadratic curve under the board. */
const GARLAND = (() => {
  const [p0, p1, p2] = [
    [104, 268],
    [300, 300],
    [496, 272],
  ] as const;
  const count = 34;
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const u = 1 - t;
    return {
      x: u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      y: u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
      leaf: i % 5 === 2,
      tone: i % 2 === 0 ? '--board-sub' : '--marigold-deep',
    };
  });
})();

const STARS = [
  [36, 22, 1.4],
  [88, 14, 1],
  [150, 26, 1.2],
  [402, 18, 1],
  [446, 30, 1.5],
  [590, 128, 1.1],
  [18, 64, 1],
  [592, 18, 1.2],
] as const;

export function ShopfrontScene({ theme }: { theme: Theme }) {
  const { t } = useTranslation();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const isNight = theme === 'night';
  const nightOnly = 'opacity-0 night:opacity-100';
  const dayOnly = 'opacity-100 night:opacity-0';

  return (
    <svg
      viewBox="0 0 600 460"
      role="img"
      aria-labelledby={id('title')}
      className="scene block h-auto w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <title id={id('title')}>{isNight ? t('scene.title_night') : t('scene.title_day')}</title>

      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--sky-top)' }} />
          <stop offset="1" style={{ stopColor: 'var(--sky-bottom)' }} />
        </linearGradient>
        <radialGradient id={id('lamp')} cx="0.5" cy="0" r="1" fx="0.5" fy="0">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('vignette')} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
        <filter id={id('glow')} x="-25%" y="-60%" width="150%" height="220%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id={id('beam')} x="-40%" y="-5%" width="180%" height="110%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={id('soft')} x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
        <mask id={id('crescent')}>
          <circle cx="577" cy="66" r="12" fill="#fff" />
          <circle cx="583" cy="61" r="10.5" fill="#000" />
        </mask>
        <pattern id={id('shutter')} width="12" height="5" patternUnits="userSpaceOnUse">
          <rect width="12" height="5" className="fill-(--rolling-shutter)" />
          <rect y="4" width="12" height="1" className="fill-(--rolling-line)" />
        </pattern>
      </defs>

      {/* Sky, sun by day and moon with stars by night */}
      <rect width="600" height="460" fill={url('sky')} />
      <circle cx="577" cy="66" r="14" className={`fill-(--sun) ${dayOnly}`} />
      <g className={nightOnly}>
        <circle cx="577" cy="66" r="12" className="fill-(--sun)" mask={url('crescent')} />
        {STARS.map(([cx, cy, r]) => (
          <circle key={`${String(cx)}-${String(cy)}`} cx={cx} cy={cy} r={r} fill="#f4ead2" />
        ))}
      </g>

      {/* Building */}
      <rect x="60" y="44" width="480" height="372" className="fill-(--wall)" />
      <rect x="60" y="44" width="480" height="10" className="fill-(--wall-shade)" />
      <rect x="50" y="34" width="500" height="16" rx="2" className="fill-(--trim)" />
      <rect x="60" y="148" width="480" height="6" className="fill-(--wall-shade)" />

      {/* Upper window with shutters and grille */}
      <rect x="204" y="70" width="28" height="70" rx="2" className="fill-(--shutter-panel)" />
      <rect x="368" y="70" width="28" height="70" rx="2" className="fill-(--shutter-panel)" />
      <rect x="232" y="70" width="136" height="70" className="fill-(--trim)" />
      <rect x="238" y="76" width="124" height="58" className="fill-(--glass)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect
          key={i}
          x={252 + i * 15}
          y="76"
          width="2.5"
          height="58"
          className="fill-(--trim-dark)"
        />
      ))}
      <rect x="226" y="138" width="148" height="7" rx="1.5" className="fill-(--trim-dark)" />

      {/* Shop opening */}
      <rect x="92" y="262" width="20" height="150" className="fill-(--trim)" />
      <rect x="488" y="262" width="20" height="150" className="fill-(--trim)" />
      <rect x="112" y="270" width="376" height="142" className="fill-(--interior)" />
      {[330, 364, 398].map((y) => (
        <rect key={y} x="118" y={y} width="364" height="4" className="fill-(--shelf)" />
      ))}
      {SHELF_PACKETS.map((p) => (
        <rect
          key={`${String(p.x)}-${String(p.y)}`}
          x={p.x}
          y={p.y}
          width={p.w}
          height={p.h}
          rx="1.5"
          style={{ fill: `var(${p.colour})` }}
          opacity="0.92"
        />
      ))}
      <rect x="112" y="270" width="376" height="30" fill={url('shutter')} />
      <rect x="112" y="298" width="376" height="4" className="fill-(--rolling-line)" />
      <rect x="112" y="402" width="376" height="10" className="fill-(--counter)" />

      {/* Street */}
      <rect x="0" y="412" width="600" height="48" className="fill-(--pavement)" />
      <rect x="84" y="412" width="432" height="9" className="fill-(--step)" />

      {/* Tulsi planter */}
      <g>
        <ellipse cx="62" cy="396" rx="14" ry="20" className="fill-(--leaf)" />
        <ellipse cx="50" cy="404" rx="10" ry="14" className="fill-(--leaf-dark)" />
        <ellipse cx="74" cy="404" rx="10" ry="14" className="fill-(--leaf-dark)" />
        <path d="M44 412h36l-5 30H49Z" className="fill-(--pot)" />
        <rect x="42" y="410" width="40" height="6" rx="2" className="fill-(--pot)" />
      </g>

      {/* Street lamp */}
      <path
        d="M530 118 462 446h132L548 118Z"
        fill={url('lamp')}
        filter={url('beam')}
        className={nightOnly}
      />
      <rect x="560" y="112" width="7" height="334" rx="2" className="fill-(--pole)" />
      <path d="M563 114c0-12-12-16-26-14" className="stroke-(--pole)" strokeWidth="5" fill="none" />
      <path d="M528 98h20l4 12h-28Z" className="fill-(--pole)" />
      <ellipse cx="538" cy="113" rx="11" ry="4" className="fill-(--bulb)" />
      <ellipse
        cx="538"
        cy="113"
        rx="22"
        ry="9"
        fill="#ffd27a"
        filter={url('soft')}
        className={nightOnly}
      />

      {/* The new board */}
      <g transform={BOARD.transform}>
        <rect
          x="-6"
          y="-6"
          width={BOARD.width + 12}
          height={BOARD.height + 12}
          rx="8"
          filter={url('glow')}
          className={`fill-(--board-glow) ${nightOnly}`}
        />
        <rect
          width={BOARD.width}
          height={BOARD.height}
          rx="4"
          className="fill-(--board-bg) stroke-(--board-frame)"
          strokeWidth="4"
        />
        <rect
          x="9"
          y="9"
          width={BOARD.width - 18}
          height={BOARD.height - 18}
          rx="2"
          fill="none"
          className="stroke-(--board-sub)"
          strokeWidth="1.5"
          opacity="0.85"
        />
        <text
          x={BOARD.width / 2}
          y="44"
          textAnchor="middle"
          filter={url('soft')}
          className={`fill-(--board-text) text-[38px] font-[820] [font-stretch:72%] ${nightOnly}`}
          letterSpacing="2"
          aria-hidden="true"
        >
          {SAMPLE_BOARD.name}
        </text>
        <text
          x={BOARD.width / 2}
          y="44"
          textAnchor="middle"
          className="fill-(--board-text) text-[38px] font-[820] [font-stretch:72%]"
          letterSpacing="2"
        >
          {SAMPLE_BOARD.name}
        </text>
        <text
          x={BOARD.width / 2}
          y="68"
          textAnchor="middle"
          lang="kn"
          className="fill-(--board-sub) text-[18px] font-[650]"
        >
          {SAMPLE_BOARD.nameKannada}
        </text>
      </g>

      {/* Garland (toran) */}
      <g aria-hidden="true">
        {GARLAND.map((bead, i) => (
          <g key={i}>
            {bead.leaf && (
              <path
                d={`M${String(bead.x)} ${String(bead.y + 3)}q-5 10 0 18q5-8 0-18Z`}
                className="fill-(--leaf)"
              />
            )}
            <circle cx={bead.x} cy={bead.y} r="5.2" style={{ fill: `var(${bead.tone})` }} />
          </g>
        ))}
      </g>

      {/* SignSight placement overlay: dashed outline, four handles and the board size */}
      <g aria-hidden="true">
        <polygon
          points={CORNERS.map(([x, y]) => `${String(x)},${String(y)}`).join(' ')}
          fill="none"
          className="stroke-(--marking) motion-safe:animate-march"
          strokeWidth="2"
          strokeDasharray="8 8"
          strokeLinejoin="round"
        />
        {CORNERS.map(([cx, cy]) => (
          <g key={`${String(cx)}-${String(cy)}`}>
            <circle
              cx={cx}
              cy={cy}
              r="10"
              className="fill-(--handle) stroke-(--marking)"
              strokeWidth="2.5"
            />
            <circle cx={cx} cy={cy} r="3.2" className="fill-(--marking)" />
          </g>
        ))}
        <g transform="translate(410 128)">
          <rect width="94" height="24" rx="12" className="fill-(--marking)" />
          <text
            x="47"
            y="16.5"
            textAnchor="middle"
            className="fill-(--handle) text-[12px] font-semibold [font-stretch:110%]"
          >
            {t('scene.boardSize')}
          </text>
        </g>
      </g>

      {/* Night vignette, like a phone photo taken after dark */}
      <rect width="600" height="460" fill={url('vignette')} className={nightOnly} />
    </svg>
  );
}
