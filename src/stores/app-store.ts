'use client';

import { create } from 'zustand';

interface AppState {
  activeModule: string;
  dataVersion: number;
  setActiveModule: (path: string) => void;
  refreshData: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeModule: '/',
  dataVersion: 0,
  setActiveModule: (path: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    set({ activeModule: path });
  },
  refreshData: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),
}));

// Initialize from current URL on first load
if (typeof window !== 'undefined') {
  const current = window.location.pathname;
  useAppStore.getState().setActiveModule(current || '/');
}

// Listen for browser back/forward
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    useAppStore.getState().setActiveModule(window.location.pathname || '/');
  });
}
