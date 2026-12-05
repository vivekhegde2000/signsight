import { create } from 'zustand';

import { ProjectNotFoundError, projectsRepository, type ProjectsRepository } from '@/db/projects';
import type { Project } from '@/lib/project/model';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'not-found' | 'error';

/**
 * `pending`: there are changes not yet written. `saving`: a write is running.
 * `error`: the last write failed; the changes are kept and retried on the next
 * edit or flush.
 */
export type SaveStatus = 'saved' | 'pending' | 'saving' | 'error';

export interface ProjectEditorState {
  project: Project | null;
  loadStatus: LoadStatus;
  saveStatus: SaveStatus;
  /** Load a project for editing. Saves any open project first. */
  open: (projectId: string) => Promise<void>;
  /** Save pending changes and clear the editor. */
  close: () => Promise<void>;
  /** Apply a change to the open project. It is saved automatically shortly after. */
  update: (change: (project: Project) => Project) => void;
  /** Write pending changes now (for example when the page is being hidden). */
  flush: () => Promise<void>;
}

interface EditorOptions {
  repository?: Pick<ProjectsRepository, 'get' | 'save'>;
  /** Quiet time after the last change before saving (docs/ARCHITECTURE.md: about 500 ms). */
  debounceMs?: number;
}

export const AUTOSAVE_DEBOUNCE_MS = 500;

/**
 * The project being edited, with debounced auto-save (P1-12).
 *
 * Writes never overlap: a flush waits for the write in progress, and changes
 * made during a write are saved by the next one, so the newest state always wins.
 */
export function createProjectEditorStore({
  repository = projectsRepository,
  debounceMs = AUTOSAVE_DEBOUNCE_MS,
}: EditorOptions = {}) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let writing: Promise<void> | null = null;
  let openRequest = 0;

  return create<ProjectEditorState>()((set, get) => {
    function cancelTimer(): void {
      clearTimeout(timer);
      timer = undefined;
    }

    async function write(): Promise<void> {
      const snapshot = get().project;
      if (!snapshot) return;

      set({ saveStatus: 'saving' });
      try {
        const saved = await repository.save(snapshot);
        // Only mark as saved if nothing changed while the write was running.
        if (get().project === snapshot) {
          set({ project: saved, saveStatus: 'saved' });
        } else if (get().project?.id === snapshot.id) {
          set({ saveStatus: 'pending' });
        }
      } catch (error) {
        if (get().project?.id !== snapshot.id) return; // a different project is open now
        if (error instanceof ProjectNotFoundError) {
          cancelTimer();
          set({ project: null, loadStatus: 'not-found', saveStatus: 'saved' });
        } else {
          console.error('SignSight: saving the project failed', error);
          set({ saveStatus: 'error' });
        }
      }
    }

    async function flush(): Promise<void> {
      cancelTimer();
      // Wait for a running write, then keep writing until nothing is pending.
      for (let guard = 0; guard < 50; guard += 1) {
        if (writing) await writing;
        const { saveStatus, project } = get();
        if (!project || (saveStatus !== 'pending' && saveStatus !== 'error')) return;
        writing = write().finally(() => {
          writing = null;
        });
        await writing;
        if (get().saveStatus === 'error') return; // do not spin on a failing write
      }
    }

    return {
      project: null,
      loadStatus: 'idle',
      saveStatus: 'saved',

      async open(projectId) {
        const request = ++openRequest;
        await flush();
        if (request !== openRequest) return;

        if (get().project?.id === projectId && get().loadStatus === 'ready') return;
        set({ project: null, loadStatus: 'loading', saveStatus: 'saved' });

        try {
          const project = await repository.get(projectId);
          if (request !== openRequest) return; // a newer open() took over
          set(
            project
              ? { project, loadStatus: 'ready', saveStatus: 'saved' }
              : { project: null, loadStatus: 'not-found' },
          );
        } catch (error) {
          if (request !== openRequest) return;
          console.error('SignSight: opening the project failed', error);
          set({ project: null, loadStatus: 'error' });
        }
      },

      async close() {
        const request = ++openRequest;
        await flush();
        // A newer open() owns the editor now (for example React StrictMode's
        // unmount-and-remount, or moving straight to another project).
        if (request !== openRequest) return;
        cancelTimer();
        set({ project: null, loadStatus: 'idle', saveStatus: 'saved' });
      },

      update(change) {
        const current = get().project;
        if (!current) return;
        const next = change(current);
        if (next === current) return;

        set({ project: next, saveStatus: 'pending' });
        cancelTimer();
        timer = setTimeout(() => {
          void flush();
        }, debounceMs);
      },

      flush,
    };
  });
}

/** The app's project editor. */
export const useProjectEditor = createProjectEditorStore();
