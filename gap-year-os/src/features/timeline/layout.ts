import { addDays, daysBetween, maxDate, minDate, startOfWeek } from '../../lib/dates'
import { lastDay } from '../../lib/events'
import { describeRecurrence } from '../../lib/recurrence'
import type { Category, DateStr, Goal, ItemRef, PlanEvent } from '../../store/types'

/**
 * Pure layout maths for the timeline: what goes where, which row, what clashes.
 * No React here, so it's easy to test and reason about.
 */

export type Zoom = 'week' | 'month' | 'quarter' | 'full'

export type Shape = 'period' | 'span' | 'recurring' | 'deadline' | 'event' | 'task' | 'milestone'

export type TLItem = {
  key: string
  ref: ItemRef
  shape: Shape
  /** Bars have a start and an end; markers are a single day. */
  bar: boolean
  title: string
  sub?: string
  categoryId: string
  start: DateStr
  end: DateStr
  done: boolean
  /** Recurring item with no end date: the bar fades out at the right. */
  openEnded?: boolean
  draggable: boolean
  resizable: boolean
}

export type Placed = TLItem & { row: number }

export type Lane = { category: Category; items: Placed[]; rows: number }

/** Turn saved data into timeline items. Habits live on Today and Week, not here. */
export function toItems(events: PlanEvent[], goals: Goal[]): TLItem[] {
  const out: TLItem[] = []
  for (const e of events) {
    const ref: ItemRef = { kind: 'event', id: e.id }
    const done = e.status === 'done'
    if (e.type === 'recurring') {
      out.push({
        key: e.id,
        ref,
        shape: 'recurring',
        bar: true,
        title: e.title,
        sub: e.recurrence ? describeRecurrence(e.recurrence) : undefined,
        categoryId: e.categoryId,
        start: e.start,
        end: e.end ?? e.start,
        openEnded: !e.end,
        done: false,
        draggable: !!e.end,
        resizable: !!e.end,
      })
    } else if (e.type === 'period' || lastDay(e) > e.start) {
      out.push({
        key: e.id,
        ref,
        shape: e.type === 'period' ? 'period' : 'span',
        bar: true,
        title: e.title,
        categoryId: e.categoryId,
        start: e.start,
        end: lastDay(e),
        done,
        draggable: true,
        resizable: true,
      })
    } else {
      out.push({
        key: e.id,
        ref,
        shape: e.type === 'deadline' ? 'deadline' : e.type === 'task' ? 'task' : 'event',
        bar: false,
        title: e.title,
        categoryId: e.categoryId,
        start: e.start,
        end: e.start,
        done,
        draggable: true,
        resizable: false,
      })
    }
  }
  for (const g of goals) {
    if (!g.targetDate) continue
    out.push({
      key: `goal-${g.id}`,
      ref: { kind: 'goal', id: g.id },
      shape: 'milestone',
      bar: false,
      title: g.title,
      categoryId: g.categoryId,
      start: g.targetDate,
      end: g.targetDate,
      done: g.status === 'done',
      draggable: true,
      resizable: false,
    })
  }
  return out
}

/**
 * The visible date range. It starts a little before today and grows to fit
 * everything you've added (ongoing items that started earlier are included in full).
 */
export function computeRange(items: TLItem[], today: DateStr): { start: DateStr; end: DateStr } {
  let start = addDays(startOfWeek(today), -14)
  let end = addDays(today, 182)
  for (const it of items) {
    const last = it.openEnded ? it.start : it.end
    if (last >= addDays(today, -14)) start = minDate(start, it.start)
    end = maxDate(end, addDays(last, 45))
  }
  // Begin on a Monday so week lines line up.
  return { start: startOfWeek(start), end }
}

/** Pixels per day for each zoom level, given the visible width. */
export function dayWidthFor(zoom: Zoom, viewWidth: number, totalDays: number): number {
  const w = Math.max(280, viewWidth)
  switch (zoom) {
    case 'week':
      return Math.max(44, w / 7.5)
    case 'month':
      return Math.max(10, w / 32)
    case 'quarter':
      return Math.max(3.5, w / 95)
    case 'full':
      return Math.max(1.2, (w - 24) / totalDays)
  }
}

/** Bars narrower than this (in px) show their title beside the bar instead of inside. */
export const NARROW_BAR = 64

/** Rough width of a marker's label, used so labels don't overlap. */
function markerLabelWidth(title: string): number {
  return Math.min(190, 30 + title.length * 7.2)
}

/** Horizontal extent in pixels, used for row packing. */
export function extent(it: TLItem, x: (d: DateStr) => number, dw: number, rangeEnd: DateStr): [number, number] {
  if (it.bar) {
    const end = it.openEnded ? rangeEnd : it.end
    const left = x(it.start)
    const right = Math.max(left + 14, x(end) + dw)
    // Short bars show their label beside them, so reserve room for it.
    return [left, right - left < NARROW_BAR ? right + markerLabelWidth(it.title) : right]
  }
  const centre = x(it.start) + dw / 2
  return [centre - 14, centre + markerLabelWidth(it.title)]
}

/**
 * Group items into one lane per category and stack overlapping items into rows,
 * so nothing covers anything else.
 */
export function buildLanes(
  items: TLItem[],
  categories: Category[],
  x: (d: DateStr) => number,
  dw: number,
  rangeEnd: DateStr,
): Lane[] {
  return categories.map((category) => {
    const mine = items
      .filter((i) => i.categoryId === category.id)
      .sort((a, b) => a.start.localeCompare(b.start) || Number(b.bar) - Number(a.bar) || b.end.localeCompare(a.end))
    const rowEnds: number[] = []
    const placed: Placed[] = mine.map((it) => {
      const [left, right] = extent(it, x, dw, rangeEnd)
      let row = rowEnds.findIndex((r) => r + 8 <= left)
      if (row === -1) {
        row = rowEnds.length
        rowEnds.push(right)
      } else rowEnds[row] = right
      return { ...it, row }
    })
    return { category, items: placed, rows: Math.max(1, rowEnds.length) }
  })
}

/** Items that can clash: bars (not recurring background commitments, not finished ones) and single-day events/deadlines. */
function clashable(items: TLItem[]) {
  const live = items.filter((i) => !i.done && i.shape !== 'recurring' && i.shape !== 'milestone' && i.shape !== 'task')
  return { bars: live.filter((i) => i.bar), points: live.filter((i) => !i.bar) }
}

/**
 * Date ranges where commitments overlap: two or more bars at once,
 * or two or more deadlines/events on the same day.
 */
export function clashRanges(items: TLItem[]): { start: DateStr; end: DateStr; count: number }[] {
  const { bars, points } = clashable(items)
  if (bars.length + points.length < 2) return []
  const all = [...bars, ...points]
  const first = all.reduce((m, i) => minDate(m, i.start), all[0].start)
  const last = all.reduce((m, i) => maxDate(m, i.end), all[0].end)
  const len = daysBetween(first, last) + 1
  const barCount = new Array(len + 1).fill(0)
  const pointCount = new Array(len).fill(0)
  for (const b of bars) {
    barCount[daysBetween(first, b.start)]++
    barCount[daysBetween(first, b.end) + 1]--
  }
  for (const p of points) pointCount[daysBetween(first, p.start)]++
  const out: { start: DateStr; end: DateStr; count: number }[] = []
  let running = 0
  let open: { start: number; count: number } | null = null
  for (let i = 0; i < len; i++) {
    running += barCount[i]
    const count = Math.max(running >= 2 ? running : 0, pointCount[i] >= 2 ? pointCount[i] : 0)
    if (count >= 2) {
      if (!open) open = { start: i, count }
      else open.count = Math.max(open.count, count)
    } else if (open) {
      out.push({ start: addDays(first, open.start), end: addDays(first, i - 1), count: open.count })
      open = null
    }
  }
  if (open) out.push({ start: addDays(first, open.start), end: addDays(first, len - 1), count: open.count })
  return out
}

/** For one bar: the stretches where it overlaps any other bar (drawn with stripes). */
export function overlapSegments(item: TLItem, items: TLItem[]): { start: DateStr; end: DateStr }[] {
  if (!item.bar || item.done || item.shape === 'recurring') return []
  const { bars } = clashable(items)
  const segs = bars
    .filter((b) => b.key !== item.key && b.start <= item.end && b.end >= item.start)
    .map((b) => ({ start: maxDate(b.start, item.start), end: minDate(b.end, item.end) }))
    .sort((a, b) => a.start.localeCompare(b.start))
  // Merge touching stretches.
  const merged: { start: DateStr; end: DateStr }[] = []
  for (const s of segs) {
    const prev = merged[merged.length - 1]
    if (prev && s.start <= addDays(prev.end, 1)) prev.end = maxDate(prev.end, s.end)
    else merged.push({ ...s })
  }
  return merged
}

/** How many pairs of things overlap (two bars at the same time, or two deadlines/events on one day). */
export function clashPairs(items: TLItem[]): number {
  const { bars, points } = clashable(items)
  let n = 0
  for (let i = 0; i < bars.length; i++)
    for (let j = i + 1; j < bars.length; j++) if (bars[i].start <= bars[j].end && bars[j].start <= bars[i].end) n++
  const perDay = new Map<string, number>()
  for (const p of points) perDay.set(p.start, (perDay.get(p.start) ?? 0) + 1)
  for (const c of perDay.values()) n += (c * (c - 1)) / 2
  return n
}
