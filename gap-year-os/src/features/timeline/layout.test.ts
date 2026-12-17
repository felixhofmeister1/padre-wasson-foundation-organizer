import { describe, expect, it } from 'vitest'
import { daysBetween } from '../../lib/dates'
import type { PlanEvent } from '../../store/types'
import { buildLanes, clashPairs, clashRanges, computeRange, overlapSegments, toItems } from './layout'

const ev = (id: string, type: PlanEvent['type'], start: string, end?: string, extra: Partial<PlanEvent> = {}): PlanEvent => ({
  id, type, title: id, categoryId: 'c', start, end, status: 'open', createdAt: 0, updatedAt: 0, ...extra,
})
const cats = [{ id: 'c', name: 'Work', color: '#fff' }]

describe('timeline layout', () => {
  it('grows the range to fit far-away items and keeps ongoing items in full', () => {
    const items = toItems([ev('far', 'deadline', '2028-03-01'), ev('ongoing', 'period', '2026-09-01', '2027-02-01')], [])
    const r = computeRange(items, '2026-12-17')
    expect(r.start <= '2026-09-01').toBe(true)
    expect(r.end >= '2028-03-01').toBe(true)
  })

  it('stacks overlapping items into separate rows', () => {
    const start = '2026-12-14'
    const x = (d: string) => daysBetween(start, d) * 10
    const items = toItems(
      [ev('a', 'period', '2027-01-01', '2027-01-31'), ev('b', 'period', '2027-01-15', '2027-02-15'), ev('c', 'period', '2027-03-01', '2027-03-10')],
      [],
    )
    const [lane] = buildLanes(items, cats, x, 10, '2027-12-31')
    const row = (k: string) => lane.items.find((i) => i.key === k)!.row
    expect(row('a')).toBe(0)
    expect(row('b')).toBe(1) // overlaps a
    expect(row('c')).toBe(0) // fits after a
    expect(lane.rows).toBe(2)
  })

  it('finds clashes between periods and between same-day deadlines', () => {
    const items = toItems(
      [
        ev('job', 'period', '2027-01-01', '2027-03-31'),
        ev('course', 'period', '2027-03-01', '2027-04-30'),
        ev('d1', 'deadline', '2027-06-01'),
        ev('d2', 'deadline', '2027-06-01'),
        ev('d3', 'deadline', '2027-02-10'), // inside one period only: not a clash
      ],
      [],
    )
    expect(clashRanges(items)).toEqual([
      { start: '2027-03-01', end: '2027-03-31', count: 2 },
      { start: '2027-06-01', end: '2027-06-01', count: 2 },
    ])
    expect(clashPairs(items)).toBe(2)
    const job = items.find((i) => i.key === 'job')!
    expect(overlapSegments(job, items)).toEqual([{ start: '2027-03-01', end: '2027-03-31' }])
  })

  it('ignores finished items and background recurring commitments', () => {
    const items = toItems(
      [
        ev('a', 'period', '2027-01-01', '2027-01-31', { status: 'done' }),
        ev('b', 'period', '2027-01-10', '2027-01-20'),
        ev('shift', 'recurring', '2027-01-01', undefined, { recurrence: { kind: 'daily' } }),
      ],
      [],
    )
    expect(clashRanges(items)).toEqual([])
  })
})
