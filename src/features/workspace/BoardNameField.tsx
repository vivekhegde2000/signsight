import { PencilLine } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { normalizeProjectName, PROJECT_NAME_MAX_LENGTH } from '@/lib/project/model';

interface BoardNameFieldProps {
  name: string;
  onChange: (name: string) => void;
}

/**
 * The board's name, editable in place. Every valid keystroke is passed on (and
 * auto-saved); an empty field is never saved, and the last good name returns
 * when the field is left.
 */
export function BoardNameField({ name, onChange }: BoardNameFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  // What the user is typing, while the field has focus. `null` shows the saved name.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    // Where the browser can size a field to its text, the pencil follows the
    // name; elsewhere the field fills the row and the pencil sits at its end.
    <div className="group flex max-w-full items-center gap-3">
      <label htmlFor={id} className="sr-only">
        {t('workspace.nameLabel')}
      </label>
      <input
        id={id}
        value={draft ?? name}
        maxLength={PROJECT_NAME_MAX_LENGTH}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        onChange={(event) => {
          const value = event.target.value;
          setDraft(value);
          const normalized = normalizeProjectName(value, '');
          if (normalized !== '' && normalized !== name) onChange(normalized);
        }}
        onBlur={() => {
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
        className="w-full min-w-0 flex-1 truncate rounded-none border-b-2 border-transparent bg-transparent py-1 text-[clamp(2.1rem,5.5vw,3.5rem)] font-display outline-offset-8 transition-colors hover:border-line-strong focus:border-accent supports-[field-sizing:content]:field-sizing-content supports-[field-sizing:content]:w-auto supports-[field-sizing:content]:max-w-full supports-[field-sizing:content]:min-w-24 supports-[field-sizing:content]:flex-initial"
      />
      <PencilLine
        aria-hidden="true"
        className="pointer-events-none size-5 shrink-0 text-ink-muted opacity-70 transition-opacity group-focus-within:opacity-0"
      />
    </div>
  );
}
