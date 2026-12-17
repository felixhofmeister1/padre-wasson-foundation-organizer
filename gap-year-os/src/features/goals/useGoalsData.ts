import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { lastDay } from '../../lib/events'
import { goalProgress } from '../../lib/goals'
import { consistency, streak } from '../../lib/habits'
import { useData } from '../../store/data'
import type { Category, DateStr, Goal, Habit, ItemRef, PlanEvent } from '../../store/types'

/** One linked item as shown on a goal card. */
export type LinkedRow = {
  ref: ItemRef
  title: string
  categoryId: string
  /** Events: done/open/skipped. Habits: always "habit". */
  state: 'done' | 'open' | 'skipped' | 'habit'
  type: PlanEvent['type'] | 'habit'
  /** Events: the (last) date. */
  date?: DateStr
  /** Habits: consistency over 30 days, 0..1. */
  ratio?: number
  streak?: number
}

export type GoalView = { goal: Goal; progress: number; linked: LinkedRow[] }

function linkedRows(goal: Goal, events: PlanEvent[], habits: Habit[], ref: DateStr): LinkedRow[] {
  const rows: LinkedRow[] = []
  for (const id of goal.linkedHabitIds) {
    const h = habits.find((x) => x.id === id)
    if (!h) continue
    rows.push({
      ref: { kind: 'habit', id },
      title: h.title,
      categoryId: h.categoryId,
      state: 'habit',
      type: 'habit',
      ratio: consistency(h, ref, 30),
      streak: streak(h, ref).count,
    })
  }
  const evs = goal.linkedEventIds
    .map((id) => events.find((x) => x.id === id))
    .filter((e): e is PlanEvent => !!e)
    .sort((a, b) => a.start.localeCompare(b.start))
  for (const e of evs) {
    rows.push({
      ref: { kind: 'event', id: e.id },
      title: e.title,
      categoryId: e.categoryId,
      state: e.type === 'recurring' ? 'open' : e.status,
      type: e.type,
      date: e.type === 'period' ? lastDay(e) : e.start,
    })
  }
  return rows
}

/** Goals grouped by category (in your category order), with progress worked out. */
export function useGoalsData(ref: DateStr) {
  const { goals, events, habits, categories } = useData(
    useShallow((s) => ({ goals: s.goals, events: s.events, habits: s.habits, categories: s.categories })),
  )
  return useMemo(() => {
    const view = (goal: Goal): GoalView => ({
      goal,
      progress: goalProgress(goal, events, habits, ref),
      linked: linkedRows(goal, events, habits, ref),
    })
    const active = goals.filter((g) => g.status === 'active').map(view)
    const achieved = goals
      .filter((g) => g.status === 'done')
      .map(view)
      .sort((a, b) => b.goal.updatedAt - a.goal.updatedAt)
    const groups: { category: Category; goals: GoalView[] }[] = []
    for (const category of categories) {
      const inCat = active
        .filter((v) => v.goal.categoryId === category.id)
        .sort((a, b) => (a.goal.targetDate ?? '9999').localeCompare(b.goal.targetDate ?? '9999') || a.goal.createdAt - b.goal.createdAt)
      if (inCat.length) groups.push({ category, goals: inCat })
    }
    const emptyCategories = categories.filter((c) => !active.some((v) => v.goal.categoryId === c.id))
    const average = active.length ? Math.round(active.reduce((n, v) => n + v.progress, 0) / active.length) : 0
    const next = active
      .filter((v) => v.goal.targetDate && v.goal.targetDate >= ref)
      .sort((a, b) => a.goal.targetDate!.localeCompare(b.goal.targetDate!))[0]
    return { groups, achieved, active, emptyCategories, average, next, total: goals.length }
  }, [goals, events, habits, categories, ref])
}
