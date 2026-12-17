import type { DateStr, Goal, Habit, PlanEvent } from '../store/types'
import { addDays, minDate } from './dates'
import { lastDay } from './events'
import { consistency } from './habits'
import { inRange, onSchedule } from './recurrence'

/**
 * How far along a goal is, 0–100.
 * Manual goals use the number you set. Automatic goals average their linked items:
 * - tasks, deadlines, events: done = 100%, otherwise 0% (skipped ones are left out)
 * - periods: done once marked done or once they've ended
 * - recurring items: share of days so far that were done
 * - habits: how consistently they were done over the last 30 days
 */
export function goalProgress(goal: Goal, events: PlanEvent[], habits: Habit[], ref: DateStr): number {
  if (goal.status === 'done') return 100
  if (goal.progressMode === 'manual') return goal.progress
  const parts: number[] = []
  for (const id of goal.linkedEventIds) {
    const e = events.find((x) => x.id === id)
    if (!e) continue
    if (e.type === 'recurring') parts.push(recurringRatio(e, ref))
    else if (e.status === 'skipped') continue
    else if (e.status === 'done') parts.push(1)
    else if (e.type === 'period') parts.push(lastDay(e) < ref ? 1 : 0)
    else parts.push(0)
  }
  for (const id of goal.linkedHabitIds) {
    const h = habits.find((x) => x.id === id)
    if (h) parts.push(consistency(h, ref, 30))
  }
  if (!parts.length) return 0
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100)
}

function recurringRatio(e: PlanEvent, ref: DateStr): number {
  if (!e.recurrence || e.start > ref) return 0
  const end = e.end ? minDate(e.end, ref) : ref
  const occ = e.occurrences ?? {}
  if (e.recurrence.kind === 'perWeek') {
    const done = Object.entries(occ).filter(([d, s]) => s === 'done' && inRange(d, e.start, end)).length
    const weeks = Math.max(1, Math.ceil((dayCount(e.start, end)) / 7))
    return Math.min(1, done / (weeks * e.recurrence.times))
  }
  let due = 0
  let done = 0
  for (let d = e.start; d <= end; d = addDays(d, 1)) {
    if (!onSchedule(e.recurrence, d) || occ[d] === 'skipped') continue
    due++
    if (occ[d] === 'done') done++
  }
  return due ? done / due : 0
}

function dayCount(a: DateStr, b: DateStr): number {
  let n = 0
  for (let d = a; d <= b && n < 4000; d = addDays(d, 1)) n++
  return n
}
