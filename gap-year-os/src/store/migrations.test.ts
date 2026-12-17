import { describe, expect, it } from 'vitest'
import { parseBackup } from '../lib/backup'
import { DEFAULT_CATEGORIES } from './defaults'
import { DATA_VERSION, migrate, normalize } from './migrations'

describe('normalize', () => {
  it('creates the default categories and nothing else for empty input', () => {
    const d = normalize({})
    expect(d.categories.map((c) => c.name)).toEqual(DEFAULT_CATEGORIES.map((c) => c.name))
    expect(d.events).toEqual([])
    expect(d.habits).toEqual([])
    expect(d.goals).toEqual([])
    expect(d.settings).toEqual({ theme: 'dark', name: '' })
  })

  it('repairs broken entries instead of crashing', () => {
    const d = normalize({
      categories: [{ id: 'c1', name: 'Study', color: 'not-a-colour' }],
      events: [
        { id: 'e1', title: 'Ok', start: '2027-01-05', categoryId: 'gone', type: 'period' },
        { id: 'e2', title: 'No date' },
        'garbage',
      ],
      habits: [{ id: 'h1', title: 'Run', start: '2026-12-01', recurrence: { kind: 'weekdays', days: [9, 1, 1] }, history: { bad: 1, '2026-12-02': { done: true } } }],
      goals: [{ id: 'g1', title: 'Fit', linkedEventIds: ['e1', 'nope'], progress: 140 }],
    })
    expect(d.categories[0].color).toMatch(/^#/)
    expect(d.events).toHaveLength(1)
    expect(d.events[0].categoryId).toBe('c1') // unknown category falls back to the first one
    expect(d.events[0].end).toBe('2027-01-05') // periods always get an end
    expect(d.habits[0].recurrence).toEqual({ kind: 'weekdays', days: [1] })
    expect(Object.keys(d.habits[0].history)).toEqual(['2026-12-02'])
    expect(d.goals[0].linkedEventIds).toEqual(['e1'])
    expect(d.goals[0].progress).toBe(100)
  })

  it('keeps valid data exactly as it is', () => {
    const input = normalize({ events: [{ id: 'e', title: 'Interview', start: '2027-02-01', time: '14:00', type: 'event', status: 'open', createdAt: 1, updatedAt: 2 }] })
    expect(normalize(JSON.parse(JSON.stringify(input)))).toEqual(input)
  })
})

describe('migrate & backups', () => {
  it('accepts the current version', () => {
    expect(migrate({ events: [] }, DATA_VERSION).events).toEqual([])
  })

  it('reads a backup file', () => {
    const file = JSON.stringify({ app: 'gap-year-os-backup', version: DATA_VERSION, data: { goals: [{ id: 'g', title: 'Learn Spanish' }] } })
    expect(parseBackup(file).goals[0].title).toBe('Learn Spanish')
  })

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('hello')).toThrow(/valid backup/)
    expect(() => parseBackup('{"foo":1}')).toThrow(/planner data/)
    expect(() => parseBackup(JSON.stringify({ app: 'gap-year-os-backup', version: 999, data: { events: [] } }))).toThrow(/newer version/)
  })
})
