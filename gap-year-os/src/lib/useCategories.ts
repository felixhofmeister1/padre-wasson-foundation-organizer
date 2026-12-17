import { useMemo } from 'react'
import { useData } from '../store/data'
import type { Category } from '../store/types'

const FALLBACK: Category = { id: '', name: 'Uncategorised', color: '#94a3b8' }

/** Look up a category by id (never undefined, so screens don't crash). */
export function useCategoryLookup(): (id: string) => Category {
  const categories = useData((s) => s.categories)
  return useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c]))
    return (id: string) => map.get(id) ?? FALLBACK
  }, [categories])
}

/** Category order, for sorting lists the way you arranged them in Settings. */
export function useCategoryOrder(): (id: string) => number {
  const categories = useData((s) => s.categories)
  return useMemo(() => {
    const map = new Map(categories.map((c, i) => [c.id, i]))
    return (id: string) => map.get(id) ?? 999
  }, [categories])
}
