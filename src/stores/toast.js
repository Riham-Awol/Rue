'use client';
import { create } from 'zustand';

let id = 0;
export const useToasts = create((set) => ({
  toasts: [],
  push(t) {
    const tid = ++id;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id: tid, ...t }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== tid) })), t.duration || 3200);
  },
  dismiss: (tid) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== tid) })),
}));

export const toast = {
  success: (message) => useToasts.getState().push({ type: 'success', message }),
  error: (message) => useToasts.getState().push({ type: 'error', message, duration: 5000 }),
  info: (message) => useToasts.getState().push({ type: 'info', message }),
};
