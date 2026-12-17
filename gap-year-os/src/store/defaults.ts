import { newId } from '../lib/ids'
import type { AppData, Category } from './types'

/** Neon accents that work on the dark background. Offered in the colour picker. */
export const PALETTE = [
  '#a78bfa', // electric violet
  '#22d3ee', // cyan
  '#a3e635', // lime
  '#fbbf24', // amber
  '#ff7a6b', // coral
  '#34d399', // mint
  '#f472b6', // pink
  '#60a5fa', // sky
  '#c084fc', // orchid
  '#fb923c', // orange
  '#2dd4bf', // teal
  '#cbd5e1', // silver
]

/** The only things that exist on first run. Rename, recolour, reorder or delete them in Settings. */
export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Study', color: '#a78bfa' },
  { name: 'Applications', color: '#22d3ee' },
  { name: 'Work', color: '#fbbf24' },
  { name: 'Internships', color: '#ff7a6b' },
  { name: 'Projects', color: '#a3e635' },
  { name: 'Fitness', color: '#34d399' },
  { name: 'Personal', color: '#f472b6' },
]

/** A brand-new, empty app: default categories and nothing else. */
export function emptyData(): AppData {
  return {
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, id: newId() })),
    events: [],
    habits: [],
    goals: [],
    settings: { theme: 'dark', name: '' },
  }
}
