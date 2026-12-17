import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { addDays, daysBetween, startOfWeek } from '../../lib/dates'
import { byDateTime, isOverdue, lastDay, occursOn, statusOn } from '../../lib/events'
import { dayStreak, isDoneOn, isDueOn, isSkippedOn, progressOn, streak, targetOn } from '../../lib/habits'
import { describeRecurrence } from '../../lib/recurrence'
import { useData } from '../../store/data'
import type { DateStr, Habit, ItemRef, PlanEvent } from '../../store/types'

/** One row in Today's checklist (a habit, a task or a deadline due today). */
export type CheckItem = {
  key: string
  ref: ItemRef
  title: string
  categoryId: string
  time?: string
  done: boolean
  skipped: boolean
  /** Habits with a target: 0..1. */
  progress?: number
  /** e.g. "20 / 30 min". */
  amount?: string
  /** e.g. "Every day · 5-day streak". */
  meta: string
  streak?: number
  icon: 'habit' | 'task' | 'deadline' | 'recurring'
}

export function useTodayData(day: DateStr) {
  const { events, habits } = useData(useShallow((s) => ({ events: s.events, habits: s.habits })))

  return useMemo(() => {
    // ---- checklist ----
    const checklist: CheckItem[] = []
    for (const h of habits) {
      if (!isDueOn(h, day)) continue
      checklist.push(habitItem(h, day))
    }
    for (const e of events) {
      if ((e.type === 'task' || e.type === 'deadline') && occursOn(e, day)) {
        checklist.push({
          key: e.id,
          ref: { kind: 'event', id: e.id },
          title: e.title,
          categoryId: e.categoryId,
          time: e.time,
          done: e.status === 'done',
          skipped: e.status === 'skipped',
          meta: e.type === 'deadline' ? 'Deadline today' : 'Task',
          icon: e.type,
        })
      }
      // "X per week" recurring items behave like a to-do until the week's count is reached.
      if (e.type === 'recurring' && e.recurrence?.kind === 'perWeek' && day >= e.start && (!e.end || day <= e.end)) {
        const mon = startOfWeek(day)
        let doneCount = 0
        for (let i = 0; i < 7; i++) if (e.occurrences?.[addDays(mon, i)] === 'done') doneCount++
        const st = statusOn(e, day)
        if (st !== 'open' || doneCount < e.recurrence.times) {
          checklist.push({
            key: `${e.id}:${day}`,
            ref: { kind: 'event', id: e.id },
            title: e.title,
            categoryId: e.categoryId,
            time: e.time,
            done: st === 'done',
            skipped: st === 'skipped',
            meta: `${doneCount} of ${e.recurrence.times} this week`,
            icon: 'recurring',
          })
        }
      }
    }
    checklist.sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'))
    const counted = checklist.filter((c) => !c.skipped)
    const doneCount = counted.filter((c) => c.done).length

    // ---- schedule: events and recurring commitments on this day ----
    const schedule = events
      .filter((e) => (e.type === 'event' || (e.type === 'recurring' && e.recurrence?.kind !== 'perWeek')) && occursOn(e, day))
      .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title))

    // ---- periods happening now ----
    const ongoing = events
      .filter((e) => e.type === 'period' && e.start <= day && lastDay(e) >= day)
      .map((e) => {
        const total = daysBetween(e.start, lastDay(e)) + 1
        const dayNo = daysBetween(e.start, day) + 1
        return { event: e, dayNo, total }
      })

    // ---- countdowns pinned to deadlines, events or periods ----
    const countdowns = events
      .filter((e) => e.pinned && e.type !== 'recurring' && e.status !== 'done' && e.start >= day)
      .sort(byDateTime)
      .map((e) => ({ event: e, days: daysBetween(day, e.start) }))

    // ---- next 3 events or deadlines after today ----
    const upNext = events
      .filter((e) => (e.type === 'event' || e.type === 'deadline' || e.type === 'period') && e.start > day && e.status === 'open')
      .sort(byDateTime)
      .slice(0, 3)

    const overdue: PlanEvent[] = events.filter((e) => isOverdue(e, day)).sort(byDateTime)

    return {
      checklist,
      doneCount,
      total: counted.length,
      allDone: counted.length > 0 && doneCount === counted.length,
      schedule,
      ongoing,
      countdowns,
      upNext,
      overdue,
      streak: dayStreak(habits, day),
      hasAnything: events.length + habits.length > 0,
      hasHabits: habits.length > 0,
    }
  }, [events, habits, day])
}

function habitItem(h: Habit, day: DateStr): CheckItem {
  const target = targetOn(h, day)
  const st = streak(h, day)
  const value = h.history[day]?.value ?? 0
  return {
    key: h.id,
    ref: { kind: 'habit', id: h.id },
    title: h.title,
    categoryId: h.categoryId,
    time: h.time,
    done: isDoneOn(h, day),
    skipped: isSkippedOn(h, day),
    progress: target !== undefined ? progressOn(h, day) : undefined,
    amount: target !== undefined ? `${value} / ${target} ${h.target?.unit ?? ''}`.trim() : undefined,
    meta: describeRecurrence(h.recurrence),
    streak: st.count,
    icon: 'habit',
  }
}
