import { CircleAlert, Info, X } from 'lucide-react';
import { useId, useRef, useState, type FocusEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { formatRatio } from '@/lib/format';
import type { RealSize } from '@/lib/project/model';
import {
  parseRealSize,
  realSizeArea,
  realSizeAspect,
  type RealSizeField,
  type RealSizeInput,
} from '@/lib/project/realSize';
import {
  formatLength,
  formatNumber,
  LENGTH_UNITS,
  lengthToInputValue,
  type LengthUnit,
} from '@/lib/units/length';

import { BoardShape } from './BoardShape';
import { useLengthUnitPreference } from './useLengthUnitPreference';

/**
 * When the entered size and the marked corners disagree by more than this
 * factor, one of them is probably wrong (a typo, the wrong unit, a corner on
 * the wrong edge). Corner placement is imprecise, so the margin is generous.
 */
const MISMATCH_FACTOR = 1.25;

interface BoardSizeFormProps {
  realSize: RealSize | undefined;
  /** The shape estimated from the marked corners; `null` if it cannot be estimated. */
  estimatedAspect: number | null;
  /** True once the user has moved the corners from where a new board starts. */
  cornersPlaced: boolean;
  /** A valid size, or `null` to clear it. Called while typing, for every valid change. */
  onChange: (size: RealSize | null) => void;
}

function inputFromSize(size: RealSize | undefined, unit: LengthUnit): RealSizeInput {
  return size
    ? {
        width: lengthToInputValue(size.width),
        height: lengthToInputValue(size.height),
        unit: size.unit,
      }
    : { width: '', height: '', unit };
}

/**
 * The board's optional real size (P1-03). With a size, the design takes its
 * exact shape; without one, the shape comes from the marked corners. Valid
 * changes are saved as they are typed; problems are pointed out once the user
 * leaves the fields, and cleared as soon as they are fixed.
 */
export function BoardSizeForm({
  realSize,
  estimatedAspect,
  cornersPlaced,
  onChange,
}: BoardSizeFormProps) {
  const { t, i18n } = useTranslation();
  const ids = { width: useId(), height: useId(), error: useId(), hint: useId() };
  const [preferredUnit, setPreferredUnit] = useLengthUnitPreference();
  /** What is being typed. `null` shows the saved size. */
  const [draft, setDraft] = useState<RealSizeInput | null>(null);
  const [showProblems, setShowProblems] = useState(false);
  const widthInput = useRef<HTMLInputElement>(null);
  const fields = useRef<HTMLDivElement>(null);

  const values = draft ?? inputFromSize(realSize, preferredUnit);
  const result = parseRealSize(values);
  const problem = showProblems && result.status === 'invalid' ? result : null;
  const isEmpty = values.width.trim() === '' && values.height.trim() === '';

  function edit(next: RealSizeInput): void {
    setDraft(next);
    const parsed = parseRealSize(next);
    if (parsed.status === 'valid') onChange(parsed.size);
    else if (parsed.status === 'empty') onChange(null);
    if (parsed.status !== 'invalid') setShowProblems(false);
  }

  function handleBlur(event: FocusEvent<HTMLElement>): void {
    // Only when focus leaves the whole size form, not when moving between its fields.
    if (fields.current?.contains(event.relatedTarget)) return;
    if (result.status === 'invalid') {
      setShowProblems(true);
    } else {
      setDraft(null); // show the saved size, as the app would write it
    }
  }

  function changeUnit(unit: LengthUnit): void {
    setPreferredUnit(unit);
    // The numbers stay as typed: the unit says what they mean.
    edit({ ...values, unit });
  }

  const sizeAspect = realSize ? realSizeAspect(realSize) : null;
  const shownAspect = sizeAspect ?? estimatedAspect;
  const mismatch =
    sizeAspect !== null &&
    estimatedAspect !== null &&
    cornersPlaced &&
    Math.max(sizeAspect, estimatedAspect) / Math.min(sizeAspect, estimatedAspect) > MISMATCH_FACTOR;
  const area = realSize ? realSizeArea(realSize) : null;

  const invalid = (field: RealSizeField) => problem?.fields.includes(field) === true;
  const describedBy = (field: RealSizeField) =>
    [ids.hint, invalid(field) ? ids.error : null].filter(Boolean).join(' ');

  return (
    <section aria-labelledby={`${ids.hint}-title`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`${ids.hint}-title`} className="text-lg font-bold [font-stretch:92%]">
          {t('boardSize.title')}
        </h3>
        <span className="font-label text-ink-muted">{t('boardSize.optional')}</span>
      </div>
      <p id={ids.hint} className="mt-1.5 text-[0.9375rem] leading-snug text-pretty text-ink-muted">
        {t('boardSize.body')}
      </p>

      <div ref={fields} className="mt-4">
        <div className="flex items-end gap-2">
          {(['width', 'height'] as const).map((field, index) => (
            <div key={field} className="flex min-w-0 flex-1 items-end gap-2">
              {index === 1 && (
                <span aria-hidden="true" className="pb-3 text-lg text-ink-muted">
                  ×
                </span>
              )}
              <div className="min-w-0 flex-1">
                <label htmlFor={ids[field]} className="font-label text-ink-muted">
                  {t(`boardSize.${field}`)}
                </label>
                <div className="relative mt-1.5">
                  <Input
                    ref={field === 'width' ? widthInput : undefined}
                    id={ids[field]}
                    inputMode="decimal"
                    autoComplete="off"
                    enterKeyHint="done"
                    maxLength={12}
                    value={values[field]}
                    aria-invalid={invalid(field) || undefined}
                    aria-describedby={describedBy(field)}
                    onChange={(event) => {
                      edit({ ...values, [field]: event.target.value });
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') event.currentTarget.blur();
                    }}
                    onBlur={handleBlur}
                    className="pr-11 tabular-nums"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-ink-muted"
                  >
                    {t(`boardSize.units.${values.unit}.short`)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <fieldset className="mt-4">
          <legend className="font-label text-ink-muted">{t('boardSize.unit')}</legend>
          <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-full border border-line-strong bg-canvas p-1">
            {LENGTH_UNITS.map((unit) => (
              <label key={unit} className="relative">
                <input
                  type="radio"
                  name={`${ids.width}-unit`}
                  value={unit}
                  checked={values.unit === unit}
                  onChange={() => {
                    changeUnit(unit);
                  }}
                  onBlur={handleBlur}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    'flex h-10 cursor-pointer items-center justify-center rounded-full text-[0.9375rem] font-semibold text-ink-muted transition-colors',
                    'peer-checked:bg-ink peer-checked:text-canvas hover:text-ink',
                    'peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus',
                    'peer-focus-visible:shadow-[0_0_0_6px_var(--focus-halo)]',
                  )}
                >
                  <span aria-hidden="true">{t(`boardSize.units.${unit}.short`)}</span>
                  {/* Names the radio "ft (feet)": the visible text, then what it means. */}
                  <span className="sr-only">
                    {t('boardSize.unitName', {
                      short: t(`boardSize.units.${unit}.short`),
                      long: t(`boardSize.units.${unit}.long`),
                    })}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {problem && (
          <p
            id={ids.error}
            role="alert"
            className="mt-3 flex gap-2 text-[0.9375rem] leading-snug font-semibold text-accent-text"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4.5 shrink-0" />
            {t(`boardSize.errors.${problem.error}`)}
          </p>
        )}

        {!isEmpty && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onBlur={handleBlur}
            className="mt-2 -ml-2 text-ink-muted"
            onClick={() => {
              setShowProblems(false);
              edit({ width: '', height: '', unit: values.unit });
              // This button disappears with the size; keep focus in the form.
              widthInput.current?.focus();
            }}
          >
            <X aria-hidden="true" />
            {t('boardSize.clear')}
          </Button>
        )}
      </div>

      {shownAspect !== null && (
        <figure className="mt-5 rounded-2xl border border-line bg-canvas/70 px-4 pt-3 pb-4">
          <BoardShape
            aspect={shownAspect}
            label={t('boardSize.shapeLabel', { ratio: formatRatio(shownAspect, i18n.language) })}
            widthLabel={realSize && formatLength(realSize.width, realSize.unit, i18n.language)}
            heightLabel={realSize && formatLength(realSize.height, realSize.unit, i18n.language)}
          />
          <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <span className="text-ink-muted">
              {realSize ? t('boardSize.shapeFromSize') : t('boardSize.shapeFromCorners')}
            </span>
            <span className="font-semibold tabular-nums">
              {realSize
                ? formatRatio(shownAspect, i18n.language)
                : t('boardSize.about', { ratio: formatRatio(shownAspect, i18n.language) })}
              {area &&
                ` · ${t(`boardSize.area.${area.unit}`, { value: formatNumber(area.value, i18n.language, 1) })}`}
            </span>
          </figcaption>
        </figure>
      )}

      {mismatch && (
        <p className="mt-3 flex gap-2 text-[0.9375rem] leading-snug text-ink-muted">
          <Info aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-peacock" />
          {t('boardSize.mismatch', { ratio: formatRatio(estimatedAspect, i18n.language) })}
        </p>
      )}
    </section>
  );
}
