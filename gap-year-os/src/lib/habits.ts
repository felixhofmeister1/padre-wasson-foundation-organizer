import type { DateStr, Habit, HabitLog } from '../store/types'
import { addDays, daysBetween, startOfWeek } from './dates'
import { inRange, onSchedule } from './recurrence'

/** The target that applies on a day (target steps can change from a chosen date). */
export function targetOn(habit: Habit, date: DateStr): number | undefined {
  const steps = habit.target?.steps
  if (!steps?.length) return undefined
  let amount = steps[0].amount
  for (const step of steps) if (step.from <= date) amount = step.amount
  return amount
}

export function logOn(habit: Habit, date: DateStr): HabitLog | undefined {
  return habit.history[date]
}

export function isDoneOn(habit: Habit, date: DateStr): boolean {
  const log = habit.history[date]
  if (!log || log.skipped) return false
  const target = targetOn(habit, date)
  if (target !== undefined) return (log.value ?? 0) >= target
  return !!log.done
}

export function isSkippedOn(habit: Habit, date: DateStr): boolean {
  return !!habit.history[date]?.skipped
}

/** 0..1: how far along today's target is (1 = done). */
export function progressOn(habit: Habit, date: DateStr): number {
  if (isDoneOn(habit, date)) return 1
  const target = targetOn(habit, date)
  if (!target) return 0
  return Math.min(1, (habit.history[date]?.value ?? 0) / target)
}

/** How many times it was done in the (Monday-start) week containing `date`. */
export function doneInWeek(habit: Habit, date: DateStr): number {
  const mon = startOfWeek(date)
  let n = 0
  for (let i = 0; i < 7; i++) if (isDoneOn(habit, addDays(mon, i))) n++
  return n
}

/** Should this habit show up as something to do on `date`? */
export function isDueOn(habit: Habit, date: DateStr): boolean {
  if (!inRange(date, habit.start, habit.end)) return false
  const rec = habit.recurrence
  if (rec.kind === 'perWeek') {
    // Show it until the week's count is reached (and keep showing it on the days it was done).
    return isDoneOn(habit, date) || isSkippedOn(habit, date) || doneInWeek(habit, date) < rec.times
  }
  return onSchedule(rec, date)
}

/**
 * Current streak.
 * Daily / weekday habits: scheduled days in a row that were done (skipped days don't break it,
 * and today only counts once it's done). "X per week": weeks in a row where the count was reached.
 */
export function streak(habit: Habit, ref: DateStr): { count: number; unit: 'day' | 'week' } {
  const rec = habit.recurrence
  if (rec.kind === 'perWeek') {
    let count = 0
    let week = startOfWeek(ref)
    const first = startOfWeek(habit.start)
    for (let i = 0; i < 520 && week >= first; i++) {
      const met = doneInWeek(habit, week) >= rec.times
      if (met) count++
      else if (i > 0) break // the current week may still be in progress
      week = addDays(week, -7)
    }
    return { count, unit: 'week' }
  }
  let count = 0
  let day = ref
  for (let i = 0; i < 3660 && day >= habit.start; i++, day = addDays(day, -1)) {
    if (habit.end && day > habit.end) continue
    if (!onSchedule(rec, day)) continue
    if (isDoneOn(habit, day)) count++
    else if (isSkippedOn(habit, day) || day === ref) continue
    else break
  }
  return { count, unit: 'day' }
}

/** 0..1: how consistently it was done over the last `days` days (used for goal progress). */
export function consistency(habit: Habit, ref: DateStr, days = 30): number {
  const from = addDays(ref, -(days - 1)) > habit.start ? addDays(ref, -(days - 1)) : habit.start
  if (from > ref) return 0
  const rec = habit.recurrence
  if (rec.kind === 'perWeek') {
    const weeks = Math.max(1, Math.ceil((daysBetween(from, ref) + 1) / 7))
    let done = 0
    for (let d = from; d <= ref; d = addDays(d, 1)) if (isDoneOn(habit, d)) done++
    return Math.min(1, done / (weeks * rec.times))
  }
  let due = 0
  let done = 0
  for (let d = from; d <= ref; d = addDays(d, 1)) {
    if (!onSchedule(rec, d) || isSkippedOn(habit, d)) continue
    // Today only counts once it's done, so the morning doesn't drag the number down.
    if (d === ref && !isDoneOn(habit, d)) continue
    due++
    if (isDoneOn(habit, d)) done++
  }
  return due ? done / due : 0
}

/**
 * The "all daily goals done" streak shown on Today: days in a row on which every habit
 * that was due got done. Today counts once everything is ticked off.
 */
export function dayStreak(habits: Habit[], ref: DateStr): number {
  if (!habits.length) return 0
  const earliest = habits.reduce((m, h) => (h.start < m ? h.start : m), ref)
  let count = 0
  for (let i = 0, day = ref; i < 3660 && day >= earliest; i++, day = addDays(day, -1)) {
    const due = habits.filter((h) => isDueOn(h, day) && !isSkippedOn(h, day))
    if (!due.length) continue
    if (due.every((h) => isDoneOn(h, day))) count++
    else if (day === ref) continue
    else break
  }
  return count
}
