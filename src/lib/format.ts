/** Locale-aware formatting helpers. Pure: the current time and locale are passed in. */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * "2 minutes ago", "yesterday", "3 days ago"; a calendar date once it is more
 * than a week old (relative phrases stop being useful by then).
 */
export function formatRelativeTime(timestamp: number, now: number, locale: string): string {
  const elapsed = now - timestamp;
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (elapsed < MINUTE) return relative.format(0, 'second'); // "now"
  if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), 'minute');
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), 'hour');
  if (elapsed < 7 * DAY) return relative.format(-Math.floor(elapsed / DAY), 'day');

  const sameYear = new Date(timestamp).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(timestamp);
}

/** "840 kB", "1.8 MB". Decimal units, as phones and file managers show them. */
export function formatFileSize(bytes: number, locale: string): string {
  const [value, unit] =
    bytes < 1_000_000 ? [bytes / 1000, 'kilobyte'] : [bytes / 1_000_000, 'megabyte'];
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: unit === 'megabyte' && value < 10 ? 1 : 0,
  }).format(Math.max(value, bytes > 0 ? 1 : 0));
}

/**
 * A shape as a ratio with the short side as 1: "3.2 : 1" for a wide board,
 * "1 : 2.5" for a tall one. No-break spaces keep it on one line.
 */
export function formatRatio(aspect: number, locale: string): string {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const [wide, tall] =
    aspect >= 1 ? [number.format(aspect), '1'] : ['1', number.format(1 / aspect)];
  return [wide, ':', tall].join(NO_BREAK_SPACE);
}

/** Written as a code point: Prettier turns a \u00a0 escape into an invisible character. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/** "4,000 × 3,000" */
export function formatDimensions(width: number, height: number, locale: string): string {
  const number = new Intl.NumberFormat(locale);
  return `${number.format(width)} × ${number.format(height)}`;
}
