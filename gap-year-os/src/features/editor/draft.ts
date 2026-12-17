import { addDays, today } from '../../lib/dates'
import { useData } from '../../store/data'
import type { DateStr, Goal, Habit, ItemRef, PlanEvent, Recurrence, TargetStep } from '../../store/types'
import type { CreateDefaults, Kind } from '../../store/ui'

/**
 * Everything the editor form can hold, for every kind of item.
 * Fields that don't apply to the chosen kind are simply ignored on save.
 */
export type Draft = {
  kind: Kind
  title: string
  categoryId: string
  /** Start / due date (habits: the day they start). */
  date: DateStr
  /** End date: periods, multi-day events, when a repeat or habit stops. */
  endDate?: DateStr
  /** Event only: repeats on a schedule (saved as a 'recurring' item). */
  repeats: boolean
  recurrence: Recurrence
  time?: string
  endTime?: string
  reminder?: number
  pinned: boolean
  notes: string
  link: string
  // Habit target, e.g. 15 min a day, changing to 30 from 1 January.
  hasTarget: boolean
  targetAmount: number
  targetUnit: string
  targetChanges: TargetStep[]
  // Goal
  description: string
  targetDate?: DateStr
  progressMode: 'manual' | 'auto'
  progress: number
  linkedEventIds: string[]
  linkedHabitIds: string[]
}

export function blankDraft(defaults: CreateDefaults, fallbackKind: Kind, fallbackCategory: string): Draft {
  const kind = defaults.kind ?? fallbackKind
  const date = defaults.date ?? today()
  return {
    kind,
    title: '',
    categoryId: defaults.categoryId ?? fallbackCategory,
    date,
    endDate: defaults.endDate ?? (kind === 'period' ? addDays(date, 30) : undefined),
    repeats: false,
    recurrence: { kind: 'daily' },
    pinned: false,
    notes: '',
    link: '',
    hasTarget: false,
    targetAmount: 15,
    targetUnit: 'min',
    targetChanges: [],
    description: '',
    progressMode: 'auto',
    progress: 0,
    linkedEventIds: [],
    linkedHabitIds: [],
  }
}

/** Fill the form from a saved item. */
export function draftFromItem(ref: ItemRef): Draft | null {
  const s = useData.getState()
  const base = blankDraft({}, 'task', s.categories[0]?.id ?? '')
  if (ref.kind === 'event') {
    const e = s.events.find((x) => x.id === ref.id)
    if (!e) return null
    const kind: Kind = e.type === 'recurring' ? 'event' : e.type
    return {
      ...base,
      kind,
      title: e.title,
      categoryId: e.categoryId,
      date: e.start,
      endDate: e.end,
      repeats: e.type === 'recurring',
      recurrence: e.recurrence ?? base.recurrence,
      time: e.time,
      endTime: e.endTime,
      reminder: e.reminder,
      pinned: !!e.pinned,
      notes: e.notes ?? '',
      link: e.link ?? '',
    }
  }
  if (ref.kind === 'habit') {
    const h = s.habits.find((x) => x.id === ref.id)
    if (!h) return null
    const steps = h.target?.steps ?? []
    return {
      ...base,
      kind: 'habit',
      title: h.title,
      categoryId: h.categoryId,
      date: h.start,
      endDate: h.end,
      recurrence: h.recurrence,
      time: h.time,
      reminder: h.reminder,
      notes: h.notes ?? '',
      link: h.link ?? '',
      hasTarget: steps.length > 0,
      targetAmount: steps[0]?.amount ?? base.targetAmount,
      targetUnit: h.target?.unit ?? base.targetUnit,
      targetChanges: steps.slice(1),
    }
  }
  const g = s.goals.find((x) => x.id === ref.id)
  if (!g) return null
  return {
    ...base,
    kind: 'goal',
    title: g.title,
    categoryId: g.categoryId,
    description: g.description ?? '',
    targetDate: g.targetDate,
    progressMode: g.progressMode,
    progress: g.progress,
    linkedEventIds: g.linkedEventIds,
    linkedHabitIds: g.linkedHabitIds,
  }
}

const clean = (s: string) => s.trim() || undefined

function toEvent(d: Draft): Omit<PlanEvent, 'id' | 'createdAt' | 'updatedAt' | 'status'> {
  const recurring = d.kind === 'event' && d.repeats
  const type: PlanEvent['type'] = recurring ? 'recurring' : (d.kind as PlanEvent['type'])
  let end = d.endDate && d.endDate > d.date ? d.endDate : undefined
  if (type === 'period') end = d.endDate && d.endDate >= d.date ? d.endDate : d.date
  if (type === 'task' || type === 'deadline') end = undefined
  return {
    type,
    title: d.title.trim(),
    categoryId: d.categoryId,
    start: d.date,
    end,
    time: type === 'period' ? undefined : d.time || undefined,
    endTime: type === 'period' || type === 'deadline' ? undefined : d.time && d.endTime ? d.endTime : undefined,
    recurrence: recurring ? d.recurrence : undefined,
    reminder: d.reminder,
    pinned: (type === 'deadline' || type === 'event' || type === 'period') && d.pinned ? true : undefined,
    notes: clean(d.notes),
    link: clean(d.link),
  }
}

function toHabit(d: Draft): Omit<Habit, 'id' | 'createdAt' | 'updatedAt' | 'history'> {
  const steps: TargetStep[] = d.hasTarget
    ? [
        { from: d.date, amount: Math.max(1, d.targetAmount) },
        ...d.targetChanges.filter((c) => c.from > d.date && c.amount > 0),
      ].sort((a, b) => a.from.localeCompare(b.from))
    : []
  return {
    title: d.title.trim(),
    categoryId: d.categoryId,
    recurrence: d.recurrence,
    start: d.date,
    end: d.endDate && d.endDate >= d.date ? d.endDate : undefined,
    target: steps.length ? { unit: d.targetUnit.trim() || 'min', steps } : undefined,
    time: d.time || undefined,
    reminder: d.reminder,
    notes: clean(d.notes),
    link: clean(d.link),
  }
}

function toGoal(d: Draft): Omit<Goal, 'id' | 'createdAt' | 'updatedAt' | 'status'> {
  return {
    title: d.title.trim(),
    categoryId: d.categoryId,
    description: clean(d.description),
    targetDate: d.targetDate,
    progressMode: d.progressMode,
    progress: Math.round(d.progress),
    linkedEventIds: d.linkedEventIds,
    linkedHabitIds: d.linkedHabitIds,
  }
}

/** Save the form: creates a new item, or updates `existing`. Returns the item's ref. */
export function saveDraft(d: Draft, existing?: ItemRef): ItemRef {
  const s = useData.getState()
  if (d.kind === 'habit') {
    if (existing?.kind === 'habit') {
      s.updateHabit(existing.id, toHabit(d))
      return existing
    }
    return { kind: 'habit', id: s.addHabit(toHabit(d)) }
  }
  if (d.kind === 'goal') {
    if (existing?.kind === 'goal') {
      s.updateGoal(existing.id, toGoal(d))
      return existing
    }
    return { kind: 'goal', id: s.addGoal({ ...toGoal(d), status: 'active' }) }
  }
  const ev = toEvent(d)
  if (existing?.kind === 'event') {
    // Changing the type keeps everything else (status, recurring history).
    s.updateEvent(existing.id, { ...ev, recurrence: ev.recurrence, end: ev.end, time: ev.time })
    return existing
  }
  return { kind: 'event', id: s.addEvent(ev) }
}
