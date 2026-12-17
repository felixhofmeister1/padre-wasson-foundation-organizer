import { create } from 'zustand'

/**
 * Screen-level state that is NOT saved (which tab is open, which sheet is showing...).
 * Your actual data lives in store/data.ts.
 */
export type Tab = 'today' | 'timeline' | 'week' | 'goals'

type UIState = {
  tab: Tab
  settingsOpen: boolean
  setTab: (tab: Tab) => void
  openSettings: () => void
  closeSettings: () => void
}

export const useUI = create<UIState>((set) => ({
  tab: 'today',
  settingsOpen: false,
  setTab: (tab) => set({ tab, settingsOpen: false }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
}))
