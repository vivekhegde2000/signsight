import { beforeEach, describe, expect, it } from 'vitest';

import { showToast, useToasts } from './toasts';

describe('toasts', () => {
  beforeEach(() => {
    useToasts.setState({ toasts: [] });
  });

  it('adds a toast with a unique id, defaulting to the info tone', () => {
    showToast('Board renamed');
    showToast('Board deleted', 'success');

    const { toasts } = useToasts.getState();
    expect(toasts.map(({ message, tone }) => ({ message, tone }))).toEqual([
      { message: 'Board renamed', tone: 'info' },
      { message: 'Board deleted', tone: 'success' },
    ]);
    expect(new Set(toasts.map((toast) => toast.id)).size).toBe(2);
  });

  it('keeps only the three newest', () => {
    for (const message of ['one', 'two', 'three', 'four']) showToast(message);

    expect(useToasts.getState().toasts.map((toast) => toast.message)).toEqual([
      'two',
      'three',
      'four',
    ]);
  });

  it('dismisses one toast and leaves the rest', () => {
    showToast('first');
    showToast('second', 'error');
    const [first] = useToasts.getState().toasts;
    if (!first) throw new Error('expected a toast');

    useToasts.getState().dismiss(first.id);

    expect(useToasts.getState().toasts.map((toast) => toast.message)).toEqual(['second']);
  });

  it('ignores an id that is not shown', () => {
    showToast('only');
    useToasts.getState().dismiss(-1);
    expect(useToasts.getState().toasts).toHaveLength(1);
  });
});
