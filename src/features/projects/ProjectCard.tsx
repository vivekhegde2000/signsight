import { Copy, Ellipsis, PencilLine, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { BlobImage } from '@/components/BlobImage';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useBlobRecord } from '@/hooks/useBlobRecord';
import { formatRelativeTime } from '@/lib/format';
import type { Project } from '@/lib/project/model';

import { projectPath } from './paths';

interface ProjectCardProps {
  project: Project;
  /** Current time, shared by all cards so their labels agree. */
  now: number;
  onRename: (project: Project) => void;
  onDuplicate: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export function ProjectCard({ project, now, onRename, onDuplicate, onDelete }: ProjectCardProps) {
  const { t, i18n } = useTranslation();
  const thumbnail = useBlobRecord(project.thumbnailId);
  // Rename and Delete open a dialog. They wait until the menu has closed and
  // focus is back on the menu button, so the dialog can return focus there.
  const afterMenuCloses = useRef<(() => void) | null>(null);

  return (
    <li className="group relative flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-2.5 shadow-card transition-transform duration-300 ease-(--ease-out-quint) focus-within:-translate-y-1 hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[calc(var(--radius-card)-0.5rem)] bg-surface-sunk">
        {/* Decorative: the board name right below is the accessible label. */}
        <BlobImage
          record={thumbnail}
          alt=""
          className="size-full object-cover transition-transform duration-500 ease-(--ease-out-quint) group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex items-center gap-2 px-2 pt-3.5 pb-1.5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg leading-tight font-bold [font-stretch:94%]">
            {/* The link stretches over the whole card; the menu button sits above it. */}
            <Link
              to={projectPath(project.id)}
              className="rounded-sm outline-offset-4 after:absolute after:inset-0 after:rounded-[var(--radius-card)]"
            >
              {project.name}
            </Link>
          </h2>
          <p className="mt-0.5 truncate text-sm text-ink-muted">
            {t('projects.edited', {
              when: formatRelativeTime(project.updatedAt, now, i18n.language),
            })}
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t('projects.menu', { name: project.name })}
            className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink data-[state=open]:bg-surface-sunk"
          >
            <Ellipsis aria-hidden="true" className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={() => {
              const action = afterMenuCloses.current;
              afterMenuCloses.current = null;
              action?.();
            }}
          >
            <DropdownMenuItem
              onSelect={() => {
                afterMenuCloses.current = () => {
                  onRename(project);
                };
              }}
            >
              <PencilLine aria-hidden="true" />
              {t('projects.rename')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                onDuplicate(project);
              }}
            >
              <Copy aria-hidden="true" />
              {t('projects.duplicate')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              destructive
              onSelect={() => {
                afterMenuCloses.current = () => {
                  onDelete(project);
                };
              }}
            >
              <Trash2 aria-hidden="true" />
              {t('projects.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}
