import {
  Camera,
  CircleAlert,
  ImagePlus,
  Images,
  Maximize,
  PersonStanding,
  ShieldCheck,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useIsTouchDevice } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/cn';
import { PHOTO_ACCEPT_ATTRIBUTE } from '@/lib/image/photoFile';
import type { Project } from '@/lib/project/model';

import { useCreateBoard } from './useCreateBoard';

const TIPS = [
  { key: 'front', icon: PersonStanding },
  { key: 'whole', icon: Maximize },
  { key: 'light', icon: Sun },
] as const satisfies readonly { key: string; icon: LucideIcon }[];

interface NewBoardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (project: Project) => void;
}

/** Step 1 of the flow: pick or take the photo the board will be previewed on. */
export function NewBoardDialog({ open, onOpenChange, onCreated }: NewBoardDialogProps) {
  const { t } = useTranslation();
  const isTouch = useIsTouchDevice();
  const { state, createFromFile, reset } = useCreateBoard(onCreated);
  const [dragging, setDragging] = useState(false);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const preparing = state.status === 'preparing';

  function handleFiles(files: FileList | null): void {
    const file = files?.[0];
    if (file) void createFromFile(file);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>): void {
    handleFiles(event.target.files);
    // Allow choosing the same file again after an error.
    event.target.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  function handleOpenChange(next: boolean): void {
    if (preparing) return; // the photo is being saved; closing now would be confusing
    if (!next) reset();
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        closeLabel={t('common.close')}
        hideClose={preparing}
        onDragOver={(event) => {
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{t('newBoard.title')}</DialogTitle>
          <DialogDescription>{t('newBoard.description')}</DialogDescription>
        </DialogHeader>

        {preparing ? (
          <div
            role="status"
            className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-line bg-surface-sunk/70 px-6 py-12 text-center"
          >
            <span className="relative grid size-20 place-items-center rounded-2xl border border-line-strong/50 bg-canvas">
              <ImagePlus
                aria-hidden="true"
                className="size-9 text-accent-text motion-safe:animate-shimmer"
              />
            </span>
            <p className="text-lg font-semibold">{t('newBoard.preparing')}</p>
            <p className="-mt-2 text-sm text-ink-muted">{t('newBoard.preparingHint')}</p>
          </div>
        ) : (
          <>
            {state.status === 'error' && (
              <div
                role="alert"
                className="mt-6 flex gap-3 rounded-2xl border border-accent-text/40 bg-accent/8 p-4"
              >
                <CircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-accent-text"
                />
                <div>
                  <p className="font-semibold">{t('newBoard.errorTitle')}</p>
                  <p className="mt-0.5 text-[0.9375rem] leading-snug text-ink-muted">
                    {t(`photoErrors.${state.code}`)}
                  </p>
                </div>
              </div>
            )}

            {/* Dropping a file is a shortcut for mouse users. The buttons inside
                do the same thing for keyboard, touch and screen-reader users. */}
            {/* eslint-disable-next-line jsx-a11y-x/no-static-element-interactions -- see above */}
            <div
              onDragEnter={() => {
                setDragging(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDragging(false);
                }
              }}
              onDrop={handleDrop}
              className={cn(
                'mt-6 flex flex-col items-stretch gap-3 rounded-2xl border-2 border-dashed p-5 transition-colors sm:p-6',
                dragging ? 'border-accent bg-accent/8' : 'border-line-strong/60 bg-surface-sunk/50',
              )}
            >
              {isTouch && (
                <Button
                  size="lg"
                  onClick={() => {
                    cameraInput.current?.click();
                  }}
                >
                  <Camera aria-hidden="true" />
                  {t('newBoard.takePhoto')}
                </Button>
              )}
              <Button
                size="lg"
                variant={isTouch ? 'outline' : 'primary'}
                onClick={() => {
                  galleryInput.current?.click();
                }}
              >
                <Images aria-hidden="true" />
                {t('newBoard.choosePhoto')}
              </Button>
              <p className="text-center text-sm text-ink-muted">
                {dragging ? (
                  <span className="font-semibold text-ink">{t('newBoard.dropActive')}</span>
                ) : (
                  <>
                    <span className="pointer-coarse:hidden">{t('newBoard.drop')} · </span>
                    {t('newBoard.formats')}
                  </>
                )}
              </p>

              <input
                ref={cameraInput}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={handleInputChange}
                data-testid="camera-input"
              />
              <input
                ref={galleryInput}
                type="file"
                accept={PHOTO_ACCEPT_ATTRIBUTE}
                hidden
                onChange={handleInputChange}
                data-testid="photo-input"
              />
            </div>

            <div className="mt-6">
              <h3 className="font-label text-ink-muted">{t('newBoard.tipsTitle')}</h3>
              <ul className="mt-3 grid gap-2.5">
                {TIPS.map(({ key, icon: Icon }) => (
                  <li key={key} className="flex items-center gap-3 text-[0.9375rem]">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-sunk text-accent-text">
                      <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.9} />
                    </span>
                    {t(`newBoard.tips.${key}`)}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-6 flex items-center gap-2.5 border-t border-line pt-5 text-sm text-ink-muted">
              <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-peacock" />
              {t('newBoard.privacy')}
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
