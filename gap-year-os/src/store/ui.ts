import { create } from 'zustand'
import type { DateStr, ItemRef } from './types'

/**
 * Screen-level state that is NOT saved (which tab is open, which sheet is showing...).
 * Your actual data lives in store/data.ts.
 */
export type Tab = 'today' | 'timeline' | 'week' | 'goals'

/** The kinds you can pick in the quick-add sheet. ('Event' with "Repeats" becomes a recurring item.) */
export type Kind = 'task' | 'event' | 'deadline' | 'period' | 'habit' | 'goal'

/** Values to pre-fill when creating something (e.g. tapping an empty day in Week). */
export type CreateDefaults = {
  kind?: Kind
  categoryId?: string
  date?: DateStr
  endDate?: DateStr
}

export type EditorState =
  | { mode: 'create'; defaults: CreateDefaults }
  /** `date`: which day it was opened from (matters for habits and recurring items). */
  | { mode: 'edit'; ref: ItemRef; date?: DateStr }

type UIState = {
  tab: Tab
  settingsOpen: boolean
  searchOpen: boolean
  editor: EditorState | null
  /** Goes up each time the editor opens, so the form starts fresh. */
  editorSession: number
  /** Remembered while the app is open so repeated adds are quicker. */
  lastKind: Kind
  lastCategoryId?: string

  setTab: (tab: Tab) => void
  openSettings: () => void
  closeSettings: () => void
  openSearch: () => void
  closeSearch: () => void
  openCreate: (defaults?: CreateDefaults) => void
  openEdit: (ref: ItemRef, date?: DateStr) => void
  closeEditor: () => void
  remember: (kind: Kind, categoryId: string) => void
}

export const useUI = create<UIState>((set) => ({
  tab: 'today',
  settingsOpen: false,
  searchOpen: false,
  editor: null,
  editorSession: 0,
  lastKind: 'task',

  setTab: (tab) => set({ tab, settingsOpen: false }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openSearch: () => set({ searchOpen: true }),
  closeSearch: () => set({ searchOpen: false }),
  openCreate: (defaults = {}) => set((s) => ({ editor: { mode: 'create', defaults }, editorSession: s.editorSession + 1 })),
  openEdit: (ref, date) =>
    set((s) => ({ editor: { mode: 'edit', ref, date }, editorSession: s.editorSession + 1, searchOpen: false })),
  closeEditor: () => set({ editor: null }),
  remember: (lastKind, lastCategoryId) => set({ lastKind, lastCategoryId }),
}))
