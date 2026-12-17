import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { addDays, daysBetween } from '../lib/dates'
import { newId } from '../lib/ids'
import { emptyData } from './defaults'
import { DATA_VERSION, migrate, normalize } from './migrations'
import type { AppData, Category, DateStr, Goal, Habit, HabitLog, PlanEvent, Settings, Status } from './types'

/**
 * THE store: all your data plus every way to change it.
 * It is saved to this device's localStorage automatically after every change.
 *
 * The storage key never changes (even if you rename the app), so your data stays put.
 */
export const STORAGE_KEY = 'gyos-data'

export type NewEvent = Omit<PlanEvent, 'id' | 'createdAt' | 'updatedAt' | 'status'> & { status?: Status }
export type NewHabit = Omit<Habit, 'id' | 'createdAt' | 'updatedAt' | 'history'> & { history?: Habit['history'] }
export type NewGoal = Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>

/** What's needed to undo a delete. */
export type Deleted =
  | { kind: 'event'; item: PlanEvent; index: number; goalIds: string[] }
  | { kind: 'habit'; item: Habit; index: number; goalIds: string[] }
  | { kind: 'goal'; item: Goal; index: number }

type Actions = {
  // Events (events, tasks, deadlines, periods, recurring)
  addEvent: (e: NewEvent) => string
  updateEvent: (id: string, patch: Partial<PlanEvent>) => void
  deleteEvent: (id: string) => Deleted | undefined
  /** Done / skip / reopen. For recurring items pass the day. */
  setEventStatus: (id: string, status: Status, date?: DateStr) => void
  /** Move to another day, keeping its length. */
  postponeEvent: (id: string, to: DateStr) => void

  // Habits
  addHabit: (h: NewHabit) => string
  updateHabit: (id: string, patch: Partial<Habit>) => void
  deleteHabit: (id: string) => Deleted | undefined
  /** Set (or clear, with undefined) what happened on a day. */
  logHabit: (id: string, date: DateStr, log: HabitLog | undefined) => void

  // Goals
  addGoal: (g: NewGoal) => string
  updateGoal: (id: string, patch: Partial<Goal>) => void
  deleteGoal: (id: string) => Deleted | undefined

  /** Put a deleted item back (the "Undo" button). */
  restore: (d: Deleted) => void

  // Categories
  addCategory: (name: string, color: string) => string
  updateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void
  /** Delete a category and move everything in it to another one. */
  deleteCategory: (id: string, moveTo: string) => void
  reorderCategories: (ids: string[]) => void

  // Settings & whole-app
  updateSettings: (patch: Partial<Settings>) => void
  /** Replace everything (used by Import). */
  replaceAll: (data: AppData) => void
  /** Delete all data and start fresh with the default categories. */
  resetAll: () => void
}

export type DataState = AppData & Actions

const stamp = () => Date.now()

export const useData = create<DataState>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      // ---------- events ----------
      addEvent: (e) => {
        const id = newId()
        const item: PlanEvent = { status: 'open', ...e, id, createdAt: stamp(), updatedAt: stamp() }
        set((s) => ({ events: [...s.events, item] }))
        return id
      },
      updateEvent: (id, patch) =>
        set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: stamp() } : e)) })),
      deleteEvent: (id) => {
        const s = get()
        const index = s.events.findIndex((e) => e.id === id)
        if (index < 0) return undefined
        const goalIds = s.goals.filter((g) => g.linkedEventIds.includes(id)).map((g) => g.id)
        set({
          events: s.events.filter((e) => e.id !== id),
          goals: s.goals.map((g) =>
            goalIds.includes(g.id) ? { ...g, linkedEventIds: g.linkedEventIds.filter((x) => x !== id) } : g,
          ),
        })
        return { kind: 'event', item: s.events[index], index, goalIds }
      },
      setEventStatus: (id, status, date) =>
        set((s) => ({
          events: s.events.map((e) => {
            if (e.id !== id) return e
            if (e.type === 'recurring' && date) {
              const occurrences = { ...e.occurrences }
              if (status === 'open') delete occurrences[date]
              else occurrences[date] = status
              return { ...e, occurrences, updatedAt: stamp() }
            }
            return { ...e, status, updatedAt: stamp() }
          }),
        })),
      postponeEvent: (id, to) =>
        set((s) => ({
          events: s.events.map((e) => {
            if (e.id !== id) return e
            const shift = daysBetween(e.start, to)
            return {
              ...e,
              start: to,
              end: e.end ? addDays(e.end, shift) : undefined,
              status: 'open',
              updatedAt: stamp(),
            }
          }),
        })),

      // ---------- habits ----------
      addHabit: (h) => {
        const id = newId()
        const item: Habit = { history: {}, ...h, id, createdAt: stamp(), updatedAt: stamp() }
        set((s) => ({ habits: [...s.habits, item] }))
        return id
      },
      updateHabit: (id, patch) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch, updatedAt: stamp() } : h)) })),
      deleteHabit: (id) => {
        const s = get()
        const index = s.habits.findIndex((h) => h.id === id)
        if (index < 0) return undefined
        const goalIds = s.goals.filter((g) => g.linkedHabitIds.includes(id)).map((g) => g.id)
        set({
          habits: s.habits.filter((h) => h.id !== id),
          goals: s.goals.map((g) =>
            goalIds.includes(g.id) ? { ...g, linkedHabitIds: g.linkedHabitIds.filter((x) => x !== id) } : g,
          ),
        })
        return { kind: 'habit', item: s.habits[index], index, goalIds }
      },
      logHabit: (id, date, log) =>
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== id) return h
            const history = { ...h.history }
            if (log && (log.done || log.skipped || (log.value ?? 0) > 0)) history[date] = log
            else delete history[date]
            return { ...h, history, updatedAt: stamp() }
          }),
        })),

      // ---------- goals ----------
      addGoal: (g) => {
        const id = newId()
        set((s) => ({ goals: [...s.goals, { ...g, id, createdAt: stamp(), updatedAt: stamp() }] }))
        return id
      },
      updateGoal: (id, patch) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: stamp() } : g)) })),
      deleteGoal: (id) => {
        const s = get()
        const index = s.goals.findIndex((g) => g.id === id)
        if (index < 0) return undefined
        set({ goals: s.goals.filter((g) => g.id !== id) })
        return { kind: 'goal', item: s.goals[index], index }
      },

      restore: (d) =>
        set((s) => {
          const insert = <T,>(arr: T[], item: T, index: number) => {
            const copy = [...arr]
            copy.splice(Math.min(index, copy.length), 0, item)
            return copy
          }
          // If its category was deleted in the meantime, use the first one.
          const catOk = s.categories.some((c) => c.id === d.item.categoryId)
          const item = catOk ? d.item : { ...d.item, categoryId: s.categories[0].id }
          if (d.kind === 'goal') return { goals: insert(s.goals, item as Goal, d.index) }
          const key = d.kind === 'event' ? 'linkedEventIds' : 'linkedHabitIds'
          const goals = s.goals.map((g) =>
            d.goalIds.includes(g.id) && !g[key].includes(d.item.id) ? { ...g, [key]: [...g[key], d.item.id] } : g,
          )
          return d.kind === 'event'
            ? { events: insert(s.events, item as PlanEvent, d.index), goals }
            : { habits: insert(s.habits, item as Habit, d.index), goals }
        }),

      // ---------- categories ----------
      addCategory: (name, color) => {
        const id = newId()
        set((s) => ({ categories: [...s.categories, { id, name: name.trim() || 'New category', color }] }))
        return id
      },
      updateCategory: (id, patch) =>
        set((s) => ({ categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      deleteCategory: (id, moveTo) =>
        set((s) => {
          if (s.categories.length <= 1 || id === moveTo) return {}
          const move = <T extends { categoryId: string }>(x: T): T =>
            x.categoryId === id ? { ...x, categoryId: moveTo } : x
          return {
            categories: s.categories.filter((c) => c.id !== id),
            events: s.events.map(move),
            habits: s.habits.map(move),
            goals: s.goals.map(move),
          }
        }),
      reorderCategories: (ids) =>
        set((s) => {
          const byId = new Map(s.categories.map((c) => [c.id, c]))
          const ordered = ids.map((id) => byId.get(id)).filter((c): c is Category => !!c)
          const rest = s.categories.filter((c) => !ids.includes(c.id))
          return { categories: [...ordered, ...rest] }
        }),

      // ---------- whole app ----------
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      replaceAll: (data) => set({ ...normalize(data) }),
      resetAll: () => set({ ...emptyData() }),
    }),
    {
      name: STORAGE_KEY,
      version: DATA_VERSION,
      storage: createJSONStorage(() => localStorage),
      // Only the data is saved, not the functions.
      partialize: (s): AppData => ({
        categories: s.categories,
        events: s.events,
        habits: s.habits,
        goals: s.goals,
        settings: s.settings,
      }),
      // Older saved data is upgraded here.
      migrate: (persisted, version) => migrate(persisted, version),
      // Saved data is checked and cleaned before it is used.
      merge: (persisted, current) => (persisted ? { ...current, ...normalize(persisted) } : current),
    },
  ),
)

/** Current data as a plain object (for export). */
export function snapshot(): AppData {
  const s = useData.getState()
  return { categories: s.categories, events: s.events, habits: s.habits, goals: s.goals, settings: s.settings }
}
