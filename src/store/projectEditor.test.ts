import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProjectNotFoundError } from '@/db/projects';
import { createProject, type Project } from '@/lib/project/model';

import { AUTOSAVE_DEBOUNCE_MS, createProjectEditorStore } from './projectEditor';

function makeProject(id: string, name = 'Board'): Project {
  let next = 1;
  return {
    ...createProject(() => `${id}-part-${String(next++)}`, {
      name,
      variantName: 'Option 1',
      photoId: `${id}-photo`,
      thumbnailId: `${id}-thumb`,
      now: 1_000,
    }),
    id,
  };
}

/** A promise whose settlement the test controls, to hold a save "in flight". */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup(stored: Project[] = [makeProject('a', 'Alpha'), makeProject('b', 'Beta')]) {
  const records = new Map(stored.map((project) => [project.id, project]));
  let clock = 2_000;

  const repository = {
    get: vi.fn((id: string) => Promise.resolve(records.get(id))),
    save: vi.fn((project: Project) => {
      if (!records.has(project.id)) return Promise.reject(new ProjectNotFoundError(project.id));
      const saved = { ...project, updatedAt: clock++ };
      records.set(project.id, saved);
      return Promise.resolve(saved);
    }),
  };
  const store = createProjectEditorStore({ repository });
  const rename = (name: string) => {
    store.getState().update((project) => ({ ...project, name }));
  };
  return { store, repository, records, rename };
}

describe('project editor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('opening', () => {
    it('starts idle with nothing open', () => {
      const { store } = setup();
      expect(store.getState()).toMatchObject({
        project: null,
        loadStatus: 'idle',
        saveStatus: 'saved',
      });
    });

    it('loads a project', async () => {
      const { store, repository } = setup();
      const reading = deferred<Project | undefined>();
      repository.get.mockReturnValueOnce(reading.promise);

      const opening = store.getState().open('a');
      await vi.waitFor(() => {
        expect(store.getState().loadStatus).toBe('loading');
      });
      reading.resolve(makeProject('a', 'Alpha'));
      await opening;

      expect(store.getState()).toMatchObject({ loadStatus: 'ready', saveStatus: 'saved' });
      expect(store.getState().project?.name).toBe('Alpha');
    });

    it('reports a project that does not exist', async () => {
      const { store } = setup();
      await store.getState().open('missing');
      expect(store.getState()).toMatchObject({ project: null, loadStatus: 'not-found' });
    });

    it('reports a storage failure', async () => {
      const { store, repository } = setup();
      const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      repository.get.mockRejectedValueOnce(new Error('disk on fire'));

      await store.getState().open('a');

      expect(store.getState()).toMatchObject({ project: null, loadStatus: 'error' });
      expect(logged).toHaveBeenCalled();
    });

    it('lets the newest request win when two overlap', async () => {
      const { store, repository } = setup();
      const slow = deferred<Project | undefined>();
      repository.get.mockReturnValueOnce(slow.promise);

      const first = store.getState().open('a');
      await vi.waitFor(() => {
        expect(repository.get).toHaveBeenCalledWith('a');
      });
      // The read of "a" is still running when the user moves on to "b".
      await store.getState().open('b');
      slow.resolve(makeProject('a', 'Alpha'));
      await first;

      expect(store.getState().project?.id).toBe('b');
      expect(store.getState().loadStatus).toBe('ready');
    });

    it('does not reload a project that is already open', async () => {
      const { store, repository } = setup();
      await store.getState().open('a');
      await store.getState().open('a');
      expect(repository.get).toHaveBeenCalledTimes(1);
    });
  });

  describe('auto-save', () => {
    it('waits for a pause in editing, then saves once', async () => {
      const { store, repository, rename } = setup();
      await store.getState().open('a');

      rename('A');
      expect(store.getState().saveStatus).toBe('pending');
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS - 1);
      rename('Ab');
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS - 1);
      expect(repository.save).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);

      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(repository.save.mock.calls[0]?.[0].name).toBe('Ab');
      expect(store.getState().saveStatus).toBe('saved');
    });

    it('takes the saved record, including its new timestamp', async () => {
      const { store, rename } = setup();
      await store.getState().open('a');

      rename('Renamed');
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

      expect(store.getState().project).toMatchObject({ name: 'Renamed', updatedAt: 2_000 });
    });

    it('does nothing when a change returns the same project', async () => {
      const { store, repository } = setup();
      await store.getState().open('a');

      store.getState().update((project) => project);
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

      expect(store.getState().saveStatus).toBe('saved');
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('ignores changes when nothing is open', () => {
      const { store } = setup();
      const change = vi.fn((project: Project) => project);
      store.getState().update(change);
      expect(change).not.toHaveBeenCalled();
    });

    it('saves at once on flush, without waiting for the pause', async () => {
      const { store, repository, rename } = setup();
      await store.getState().open('a');

      rename('Now');
      await store.getState().flush();

      expect(repository.save).toHaveBeenCalledTimes(1);
      expect(store.getState().saveStatus).toBe('saved');

      // The cancelled timer must not save a second time.
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS * 2);
      expect(repository.save).toHaveBeenCalledTimes(1);
    });

    it('saves edits made during a write with a second write, so the newest state wins', async () => {
      const { store, repository, records, rename } = setup();
      await store.getState().open('a');
      const firstWrite = deferred<Project>();
      repository.save.mockImplementationOnce(() => firstWrite.promise);

      rename('First');
      const flushing = store.getState().flush();
      await vi.waitFor(() => {
        expect(store.getState().saveStatus).toBe('saving');
      });

      rename('Second');
      const first = repository.save.mock.calls[0]?.[0];
      if (!first) throw new Error('expected a save');
      firstWrite.resolve({ ...first, updatedAt: 1_500 });
      await flushing;

      expect(repository.save).toHaveBeenCalledTimes(2);
      expect(records.get('a')?.name).toBe('Second');
      expect(store.getState().project?.name).toBe('Second');
      expect(store.getState().saveStatus).toBe('saved');
    });

    it('never runs two writes at the same time', async () => {
      const { store, repository, rename } = setup();
      await store.getState().open('a');
      let running = 0;
      let overlapped = false;
      repository.save.mockImplementation(async (project: Project) => {
        running += 1;
        overlapped ||= running > 1;
        await new Promise((resolve) => setTimeout(resolve, 50));
        running -= 1;
        return project;
      });

      rename('One');
      const first = store.getState().flush();
      rename('Two');
      const second = store.getState().flush();
      await vi.advanceTimersByTimeAsync(500);
      await Promise.all([first, second]);

      expect(overlapped).toBe(false);
      expect(store.getState().saveStatus).toBe('saved');
    });

    it('keeps the changes and reports an error when saving fails, then retries', async () => {
      const { store, repository, records, rename } = setup();
      const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      await store.getState().open('a');
      repository.save.mockRejectedValueOnce(new Error('quota'));

      rename('Kept');
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

      expect(store.getState().saveStatus).toBe('error');
      expect(store.getState().project?.name).toBe('Kept');
      expect(records.get('a')?.name).toBe('Alpha');
      expect(logged).toHaveBeenCalled();

      await store.getState().flush();

      expect(store.getState().saveStatus).toBe('saved');
      expect(records.get('a')?.name).toBe('Kept');
    });

    it('closes the editor when the project was deleted elsewhere', async () => {
      const { store, records, rename } = setup();
      await store.getState().open('a');
      records.delete('a'); // deleted in another tab

      rename('Too late');
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

      expect(store.getState()).toMatchObject({ project: null, loadStatus: 'not-found' });
      expect(records.has('a')).toBe(false);
    });
  });

  describe('closing and switching', () => {
    it('saves pending changes before closing', async () => {
      const { store, records, rename } = setup();
      await store.getState().open('a');

      rename('Saved on the way out');
      await store.getState().close();

      expect(records.get('a')?.name).toBe('Saved on the way out');
      expect(store.getState()).toMatchObject({
        project: null,
        loadStatus: 'idle',
        saveStatus: 'saved',
      });
    });

    it('saves pending changes before opening another project', async () => {
      const { store, records, rename } = setup();
      await store.getState().open('a');

      rename('Alpha edited');
      await store.getState().open('b');

      expect(records.get('a')?.name).toBe('Alpha edited');
      expect(store.getState().project?.id).toBe('b');
      expect(records.get('b')?.name).toBe('Beta');
    });

    it('survives close() followed at once by open(), as React StrictMode does', async () => {
      const { store } = setup();
      const first = store.getState().open('a');
      const closing = store.getState().close();
      const second = store.getState().open('a');
      await Promise.all([first, closing, second]);

      expect(store.getState().loadStatus).toBe('ready');
      expect(store.getState().project?.id).toBe('a');
    });

    it('does not save after closing', async () => {
      const { store, repository, rename } = setup();
      await store.getState().open('a');
      rename('Once');
      await store.getState().close();
      repository.save.mockClear();

      await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS * 2);

      expect(repository.save).not.toHaveBeenCalled();
    });
  });
});
