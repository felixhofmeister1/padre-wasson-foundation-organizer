import { describe, expect, it } from 'vitest'
import type { Habit, PlanEvent } from '../store/types'
import { addDays, daysBetween, startOfWeek, weekday } from './dates'
import { isOverdue, occursOn } from './events'
import { consistency, dayStreak, isDoneOn, isDueOn, progressOn, streak, targetOn } from './habits'
import { describeRecurrence } from './recurrence'

const habit = (over: Partial<Habit> = {}): Habit => ({
  id: 'h',
  title: 'Read',
  categoryId: 'c',
  recurrence: { kind: 'daily' },
  start: '2026-12-01',
  history: {},
  createdAt: 0,
  updatedAt: 0,
  ...over,
})

const event = (over: Partial<PlanEvent> = {}): PlanEvent => ({
  id: 'e',
  type: 'task',
  title: 'Send CV',
  categoryId: 'c',
  start: '2026-12-10',
  status: 'open',
  createdAt: 0,
  updatedAt: 0,
  ...over,
})

describe('dates', () => {
  it('handles weeks starting on Monday', () => {
    expect(weekday('2026-12-17')).toBe(4) // Thursday
    expect(startOfWeek('2026-12-17')).toBe('2026-12-14')
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14') // Sunday belongs to the same week
  })
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2026-12-17', '2027-01-01')).toBe(15)
  })
})

describe('habit targets', () => {
  const h = habit({
    target: { unit: 'min', steps: [{ from: '2026-12-01', amount: 15 }, { from: '2027-01-01', amount: 30 }] },
    history: { '2026-12-17': { value: 20 }, '2027-01-02': { value: 20 } },
  })
  it('switches target from the chosen date', () => {
    expect(targetOn(h, '2026-12-31')).toBe(15)
    expect(targetOn(h, '2027-01-01')).toBe(30)
  })
  it('judges each day against the target of that day', () => {
    expect(isDoneOn(h, '2026-12-17')).toBe(true) // 20 >= 15
    expect(isDoneOn(h, '2027-01-02')).toBe(false) // 20 < 30
    expect(progressOn(h, '2027-01-02')).toBeCloseTo(2 / 3)
  })
})

describe('habit streaks', () => {
  it('counts consecutive days and ignores an unfinished today', () => {
    const h = habit({ history: { '2026-12-14': { done: true }, '2026-12-15': { done: true }, '2026-12-16': { done: true } } })
    expect(streak(h, '2026-12-17')).toEqual({ count: 3, unit: 'day' })
  })
  it('breaks on a missed day but not on a skipped day', () => {
    const h = habit({
      history: { '2026-12-13': { done: true }, '2026-12-14': { skipped: true }, '2026-12-15': { done: true }, '2026-12-16': { done: true } },
    })
    expect(streak(h, '2026-12-17').count).toBe(3)
    const missed = habit({ history: { '2026-12-14': { done: true }, '2026-12-16': { done: true } } })
    expect(streak(missed, '2026-12-17').count).toBe(1)
  })
  it('only looks at scheduled days for weekday habits', () => {
    // Mon/Wed/Fri. Mon 14 and Wed 16 done; Tue/Thu don't matter.
    const h = habit({ recurrence: { kind: 'weekdays', days: [1, 3, 5] }, history: { '2026-12-14': { done: true }, '2026-12-16': { done: true } } })
    expect(isDueOn(h, '2026-12-17')).toBe(false)
    expect(isDueOn(h, '2026-12-18')).toBe(true)
    expect(streak(h, '2026-12-17').count).toBe(2)
  })
  it('counts weeks for "X times per week"', () => {
    const h = habit({
      recurrence: { kind: 'perWeek', times: 2 },
      history: { '2026-12-01': { done: true }, '2026-12-03': { done: true }, '2026-12-08': { done: true }, '2026-12-10': { done: true }, '2026-12-14': { done: true } },
    })
    expect(streak(h, '2026-12-17')).toEqual({ count: 2, unit: 'week' }) // this week not finished yet
    expect(isDueOn(h, '2026-12-17')).toBe(true) // 1 of 2 so far
    const met = habit({ ...h, history: { ...h.history, '2026-12-15': { done: true } } })
    expect(isDueOn(met, '2026-12-17')).toBe(false) // already 2 of 2
  })
  it('works out the all-goals day streak', () => {
    const a = habit({ id: 'a', history: { '2026-12-15': { done: true }, '2026-12-16': { done: true } } })
    const b = habit({ id: 'b', history: { '2026-12-15': { done: true }, '2026-12-16': { done: true }, '2026-12-17': { done: true } } })
    expect(dayStreak([a, b], '2026-12-17')).toBe(2)
    expect(dayStreak([], '2026-12-17')).toBe(0)
  })
  it('measures consistency for goal progress', () => {
    const h = habit({ start: '2026-12-14', history: { '2026-12-14': { done: true }, '2026-12-15': { done: true } } })
    // 14, 15, 16 were due (today 17 not done yet, so not counted): 2 of 3
    expect(consistency(h, '2026-12-17')).toBeCloseTo(2 / 3)
  })
})

describe('events', () => {
  it('marks open tasks and deadlines in the past as overdue', () => {
    expect(isOverdue(event(), '2026-12-17')).toBe(true)
    expect(isOverdue(event({ status: 'done' }), '2026-12-17')).toBe(false)
    expect(isOverdue(event({ type: 'event' }), '2026-12-17')).toBe(false)
    expect(isOverdue(event({ start: '2026-12-17' }), '2026-12-17')).toBe(false)
  })
  it('places recurring items on their weekdays', () => {
    const shift = event({ type: 'recurring', recurrence: { kind: 'weekdays', days: [1, 3] }, start: '2026-12-01' })
    expect(occursOn(shift, '2026-12-14')).toBe(true) // Monday
    expect(occursOn(shift, '2026-12-15')).toBe(false)
    expect(occursOn(shift, '2026-11-30')).toBe(false) // before it starts
  })
  it('describes recurrences', () => {
    expect(describeRecurrence({ kind: 'weekdays', days: [1, 2, 3, 4, 5] })).toBe('Weekdays')
    expect(describeRecurrence({ kind: 'weekdays', days: [5, 1] })).toBe('Mon, Fri')
    expect(describeRecurrence({ kind: 'perWeek', times: 3 })).toBe('3× a week')
  })
})
