import { toast } from '../components/ui/toast'
import { celebrate } from '../lib/celebrate'
import { friendlyDate } from '../lib/dates'
import { isDoneOn, targetOn } from '../lib/habits'
import { useData } from '../store/data'
import type { DateStr, ItemRef, Status } from '../store/types'

/**
 * Everyday actions used across all screens. Each one updates the data and,
 * where it helps, shows a short message with an Undo button.
 */

export function deleteItem(ref: ItemRef): void {
  const s = useData.getState()
  const deleted =
    ref.kind === 'event' ? s.deleteEvent(ref.id) : ref.kind === 'habit' ? s.deleteHabit(ref.id) : s.deleteGoal(ref.id)
  if (deleted) {
    toast(`Deleted “${deleted.item.title}”`, { label: 'Undo', onClick: () => useData.getState().restore(deleted) })
  }
}

/** Done / skipped / reopen. Recurring items need the day. */
export function setEventStatus(id: string, status: Status, date?: DateStr): void {
  const s = useData.getState()
  const e = s.events.find((x) => x.id === id)
  if (!e) return
  const before = e.type === 'recurring' && date ? (e.occurrences?.[date] ?? 'open') : e.status
  s.setEventStatus(id, status, date)
  if (status === 'skipped') {
    toast(`Skipped “${e.title}”`, { label: 'Undo', onClick: () => useData.getState().setEventStatus(id, before, date) })
  }
}

export function toggleEventDone(id: string, date?: DateStr): void {
  const e = useData.getState().events.find((x) => x.id === id)
  if (!e) return
  const current = e.type === 'recurring' && date ? (e.occurrences?.[date] ?? 'open') : e.status
  setEventStatus(id, current === 'done' ? 'open' : 'done', date)
}

/** Move to another day (keeps its length), with Undo. */
export function postpone(id: string, to: DateStr): void {
  const s = useData.getState()
  const e = s.events.find((x) => x.id === id)
  if (!e) return
  const { start, end, status } = e
  s.postponeEvent(id, to)
  toast(`Moved to ${friendlyDate(to)}`, {
    label: 'Undo',
    onClick: () => useData.getState().updateEvent(id, { start, end, status }),
  })
}

/** Tick a habit off for a day (or un-tick it). Habits with a target are filled to the target. */
export function toggleHabit(id: string, date: DateStr): void {
  const s = useData.getState()
  const h = s.habits.find((x) => x.id === id)
  if (!h) return
  if (isDoneOn(h, date)) {
    s.logHabit(id, date, undefined)
    return
  }
  const target = targetOn(h, date)
  s.logHabit(id, date, target !== undefined ? { value: target } : { done: true })
}

/** Add an amount (e.g. +15 minutes) to today's progress. */
export function addToHabit(id: string, date: DateStr, amount: number): void {
  const s = useData.getState()
  const h = s.habits.find((x) => x.id === id)
  if (!h) return
  const value = Math.max(0, (h.history[date]?.value ?? 0) + amount)
  s.logHabit(id, date, { value })
}

export function skipHabit(id: string, date: DateStr): void {
  const s = useData.getState()
  const h = s.habits.find((x) => x.id === id)
  if (!h) return
  const before = h.history[date]
  s.logHabit(id, date, { skipped: true })
  toast(`Skipped “${h.title}” for ${friendlyDate(date).toLowerCase()}`, {
    label: 'Undo',
    onClick: () => useData.getState().logHabit(id, date, before),
  })
}

export function unskipHabit(id: string, date: DateStr): void {
  useData.getState().logHabit(id, date, undefined)
}

/** Mark a goal as achieved (with confetti) or reopen it. */
export function setGoalAchieved(id: string, achieved: boolean): void {
  const s = useData.getState()
  const g = s.goals.find((x) => x.id === id)
  if (!g) return
  s.updateGoal(id, { status: achieved ? 'done' : 'active' })
  if (achieved) {
    const color = s.categories.find((c) => c.id === g.categoryId)?.color
    celebrate(color ? [color, '#ffffff', '#fbbf24'] : [])
    toast(`Achieved “${g.title}”`, { label: 'Undo', onClick: () => useData.getState().updateGoal(id, { status: 'active' }) })
  }
}

/** Nudge a hand-set goal's progress up or down. */
export function nudgeGoal(id: string, by: number): void {
  const s = useData.getState()
  const g = s.goals.find((x) => x.id === id)
  if (!g) return
  s.updateGoal(id, { progress: Math.max(0, Math.min(100, Math.round((g.progress + by) / 5) * 5)) })
}
