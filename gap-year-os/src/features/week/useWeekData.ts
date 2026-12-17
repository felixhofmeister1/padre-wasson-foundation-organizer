import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { weekDays } from '../../lib/dates'
import { lastDay, occursOn, statusOn } from '../../lib/events'
import { isDoneOn, isDueOn, isSkippedOn } from '../../lib/habits'
import { useData } from '../../store/data'
import type { DateStr, Habit, PlanEvent } from '../../store/types'

export type DayData = {
  date: DateStr
  /** Single-day things on this day, in time order. */
  items: { event: PlanEvent; done: boolean }[]
  habits: { habit: Habit; done: boolean; skipped: boolean }[]
}

/** Everything in the week containing `anyDay` (Monday to Sunday). */
export function useWeekData(anyDay: DateStr) {
  const { events, habits } = useData(useShallow((s) => ({ events: s.events, habits: s.habits })))
  return useMemo(() => {
    const days = weekDays(anyDay)
    const mon = days[0]
    const sun = days[6]
    // Periods and multi-day events overlapping this week: shown as bars across the days.
    const spans = events
      .filter((e) => (e.type === 'period' || (e.type === 'event' && lastDay(e) > e.start)) && e.start <= sun && lastDay(e) >= mon)
      .sort((a, b) => a.start.localeCompare(b.start) || lastDay(b).localeCompare(lastDay(a)))
    const perDay: DayData[] = days.map((date) => ({
      date,
      items: events
        .filter((e) => {
          if (e.type === 'period') return false
          if (e.type === 'event' && lastDay(e) > e.start) return false
          return occursOn(e, date)
        })
        .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title))
        .map((event) => ({ event, done: statusOn(event, date) === 'done' })),
      habits: habits
        .filter((h) => isDueOn(h, date))
        .map((habit) => ({ habit, done: isDoneOn(habit, date), skipped: isSkippedOn(habit, date) })),
    }))
    // "X per week" repeats: listed once for the week.
    const weekly = events.filter((e) => e.type === 'recurring' && e.recurrence?.kind === 'perWeek' && e.start <= sun && (!e.end || e.end >= mon))
    const count = perDay.reduce((n, d) => n + d.items.length, 0) + spans.length
    return { days: perDay, spans, weekly, mon, sun, count }
  }, [events, habits, anyDay])
}
