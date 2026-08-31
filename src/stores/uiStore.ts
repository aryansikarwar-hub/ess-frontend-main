import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';
export type Density = 'comfortable' | 'compact';

interface UiState {
  theme: { mode: ThemeMode };
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandPaletteOpen: boolean;
  density: Density;

  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setDensity: (density: Density) => void;
}

/** Resolve `system` against the OS preference and stamp the root element. */
export function applyTheme(mode: ThemeMode): void {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = mode === 'dark' || (mode === 'system' && prefersDark);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      // Light-first, not 'system'.
      //
      // This is a shared instrument: screenshots go into reports, engineers
      // compare screens side by side, and a printed lot summary has to match
      // what was on the monitor. Letting each desktop's OS setting decide the
      // default made the same page look different to two people reading it
      // together. Dark is a deliberate choice here, not an inherited one.
      //
      // Nested so the inline boot script in index.html can read
      // `state.theme.mode` without knowing anything else about this store.
      theme: { mode: 'light' },
      sidebarCollapsed: false,
      mobileNavOpen: false,
      commandPaletteOpen: false,
      density: 'compact',

      setTheme(mode) {
        set({ theme: { mode } });
        applyTheme(mode);
      },

      toggleTheme() {
        const current = get().theme.mode;
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const resolved = current === 'system' ? (prefersDark ? 'dark' : 'light') : current;
        const next: ThemeMode = resolved === 'dark' ? 'light' : 'dark';
        set({ theme: { mode: next } });
        applyTheme(next);
      },

      toggleSidebar() {
        set({ sidebarCollapsed: !get().sidebarCollapsed });
      },

      setSidebarCollapsed(sidebarCollapsed) {
        set({ sidebarCollapsed });
      },

      setMobileNavOpen(mobileNavOpen) {
        set({ mobileNavOpen });
      },

      setCommandPaletteOpen(commandPaletteOpen) {
        set({ commandPaletteOpen });
      },

      setDensity(density) {
        set({ density });
      },
    }),
    {
      name: 'ess.theme',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        density: state.density,
      }),
    },
  ),
);
