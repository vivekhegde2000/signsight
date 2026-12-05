import { create } from 'zustand';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: number;
  tone: ToastTone;
  /** Already translated text. */
  message: string;
}

interface ToastState {
  toasts: ToastMessage[];
  show: (message: string, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
}

const MAX_VISIBLE = 3;
let nextId = 1;

/** Short confirmations and errors shown briefly at the edge of the screen. */
export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  show: (message, tone = 'info') => {
    set((state) => ({
      toasts: [...state.toasts, { id: nextId++, tone, message }].slice(-MAX_VISIBLE),
    }));
  },
  dismiss: (id) => {
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
  },
}));

/** Show a toast from anywhere, including outside React components. */
export function showToast(message: string, tone: ToastTone = 'info'): void {
  useToasts.getState().show(message, tone);
}
