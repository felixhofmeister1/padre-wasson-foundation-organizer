import { isDateStr } from '../lib/dates'
import { newId } from '../lib/ids'
import { normalizeRecurrence } from '../lib/recurrence'
import { emptyData, PALETTE } from './defaults'
import type { AppData, Category, Goal, Habit, HabitLog, PlanEvent, Status, TargetStep } from './types'

/**
 * Version of the saved data format.
 *
 * HOW TO CHANGE THE DATA FORMAT SAFELY
 * 1. Change the types in types.ts.
 * 2. Increase DATA_VERSION by 1.
 * 3. Add a step to STEPS below that turns the previous version into the new one.
 * Old saved data (and old backup files) are then upgraded automatically on load.
 */
export const DATA_VERSION = 1

type Raw = Record<string, unknown>

/** Upgrade steps: STEPS[n] turns version n data into version n + 1. */
const STEPS: Record<number, (data: Raw) => Raw> = {
  // Example for the future:
  // 1: (data) => ({ ...data, events: (data.events as Raw[]).map((e) => ({ ...e, newField: 'x' })) }),
}

/** Bring saved data of any older version up to date, then clean it up. */
export function migrate(data: unknown, fromVersion: number): AppData {
  let raw = (data && typeof data === 'object' ? data : {}) as Raw
  for (let v = Math.max(0, fromVersion); v < DATA_VERSION; v++) {
    const step = STEPS[v]
    if (step) raw = step(raw)
  }
  return normalize(raw)
}

/**
 * Make sure data has the right shape: fills in missing fields, drops broken entries.
 * This protects the app from damaged or hand-edited backup files.
 */
export function normalize(input: unknown): AppData {
  const raw = (input && typeof input === 'object' ? input : {}) as Raw
  const fresh = emptyData()
  const now = Date.now()

  const categories: Category[] = Array.isArray(raw.categories)
    ? (raw.categories as Raw[])
        .filter((c) => c && typeof c === 'object')
        .map((c, i) => ({
          id: str(c.id) || newId(),
          name: str(c.name) || 'Untitled',
          color: isColor(c.color) ? (c.color as string) : PALETTE[i % PALETTE.length],
        }))
    : fresh.categories
  if (!categories.length) categories.push(...fresh.categories)
  const catIds = new Set(categories.map((c) => c.id))
  const fallbackCat = categories[0].id
  const cat = (v: unknown) => (typeof v === 'string' && catIds.has(v) ? v : fallbackCat)

  const events: PlanEvent[] = list(raw.events).flatMap((e) => {
    const start = isDateStr(e.start) ? (e.start as string) : undefined
    if (!start) return []
    const type = ['event', 'task', 'deadline', 'period', 'recurring'].includes(e.type as string)
      ? (e.type as PlanEvent['type'])
      : 'event'
    const end = isDateStr(e.end) && (e.end as string) >= start ? (e.end as string) : undefined
    const ev: PlanEvent = {
      id: str(e.id) || newId(),
      type,
      title: str(e.title) || 'Untitled',
      categoryId: cat(e.categoryId),
      start,
      end: type === 'period' ? (end ?? start) : end,
      time: isTime(e.time) ? (e.time as string) : undefined,
      endTime: isTime(e.endTime) ? (e.endTime as string) : undefined,
      status: (['open', 'done', 'skipped'].includes(e.status as string) ? e.status : 'open') as Status,
      recurrence: type === 'recurring' ? normalizeRecurrence(e.recurrence) : undefined,
      occurrences: type === 'recurring' ? dateRecord(e.occurrences, (v) => (v === 'done' || v === 'skipped' ? v : undefined)) : undefined,
      notes: str(e.notes) || undefined,
      link: str(e.link) || undefined,
      reminder: num(e.reminder),
      pinned: e.pinned === true || undefined,
      createdAt: num(e.createdAt) ?? now,
      updatedAt: num(e.updatedAt) ?? now,
    }
    return [ev]
  })

  const habits: Habit[] = list(raw.habits).flatMap((h) => {
    const start = isDateStr(h.start) ? (h.start as string) : undefined
    if (!start) return []
    const t = h.target as Raw | undefined
    const steps: TargetStep[] = t && Array.isArray(t.steps)
      ? (t.steps as Raw[])
          .filter((s) => isDateStr(s.from) && Number(s.amount) > 0)
          .map((s) => ({ from: s.from as string, amount: Number(s.amount) }))
          .sort((a, b) => a.from.localeCompare(b.from))
      : []
    const habit: Habit = {
      id: str(h.id) || newId(),
      title: str(h.title) || 'Untitled',
      categoryId: cat(h.categoryId),
      recurrence: normalizeRecurrence(h.recurrence),
      start,
      end: isDateStr(h.end) && (h.end as string) >= start ? (h.end as string) : undefined,
      target: steps.length ? { unit: str(t?.unit) || 'min', steps } : undefined,
      history: dateRecord(h.history, (v) => {
        if (!v || typeof v !== 'object') return undefined
        const l = v as Raw
        const log: HabitLog = {}
        if (l.done === true) log.done = true
        if (l.skipped === true) log.skipped = true
        if (Number(l.value) > 0) log.value = Number(l.value)
        return Object.keys(log).length ? log : undefined
      }),
      time: isTime(h.time) ? (h.time as string) : undefined,
      reminder: num(h.reminder),
      notes: str(h.notes) || undefined,
      link: str(h.link) || undefined,
      createdAt: num(h.createdAt) ?? now,
      updatedAt: num(h.updatedAt) ?? now,
    }
    return [habit]
  })

  const eventIds = new Set(events.map((e) => e.id))
  const habitIds = new Set(habits.map((h) => h.id))
  const goals: Goal[] = list(raw.goals).map((g) => ({
    id: str(g.id) || newId(),
    title: str(g.title) || 'Untitled',
    categoryId: cat(g.categoryId),
    description: str(g.description) || undefined,
    targetDate: isDateStr(g.targetDate) ? (g.targetDate as string) : undefined,
    progressMode: g.progressMode === 'auto' ? 'auto' : 'manual',
    progress: Math.min(100, Math.max(0, Math.round(Number(g.progress) || 0))),
    linkedEventIds: ids(g.linkedEventIds).filter((id) => eventIds.has(id)),
    linkedHabitIds: ids(g.linkedHabitIds).filter((id) => habitIds.has(id)),
    status: g.status === 'done' ? 'done' : 'active',
    createdAt: num(g.createdAt) ?? now,
    updatedAt: num(g.updatedAt) ?? now,
  }))

  const s = (raw.settings ?? {}) as Raw
  return {
    categories,
    events,
    habits,
    goals,
    settings: {
      theme: s.theme === 'light' ? 'light' : 'dark',
      name: str(s.name).slice(0, 40),
    },
  }
}

// ---- small helpers ----

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}
function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}
function list(v: unknown): Raw[] {
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as Raw[]) : []
}
function ids(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []
}
function isTime(v: unknown): boolean {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
}
function isColor(v: unknown): boolean {
  return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
}
function dateRecord<T>(v: unknown, map: (x: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {}
  if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v as Raw)) {
      if (!isDateStr(k)) continue
      const m = map(x)
      if (m !== undefined) out[k] = m
    }
  }
  return out
}
