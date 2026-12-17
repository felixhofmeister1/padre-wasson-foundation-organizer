import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EVENT_ICON, KIND_META } from '../../components/items/meta'
import { Pressable } from '../../components/ui/Pressable'
import { cn } from '../../lib/cn'
import { friendlyDate } from '../../lib/dates'
import { useData } from '../../store/data'

/** Pick which timeline items and habits count towards a goal. */
export function LinkPicker({
  eventIds,
  habitIds,
  onChange,
}: {
  eventIds: string[]
  habitIds: string[]
  onChange: (eventIds: string[], habitIds: string[]) => void
}) {
  const events = useData((s) => s.events)
  const habits = useData((s) => s.habits)
  const categories = useData((s) => s.categories)
  const [q, setQ] = useState('')

  const rows = useMemo(() => {
    const color = (id: string) => categories.find((c) => c.id === id)?.color ?? '#888'
    const all = [
      ...habits.map((h) => ({ kind: 'habit' as const, id: h.id, title: h.title, meta: 'Habit', color: color(h.categoryId), icon: KIND_META.habit.icon })),
      ...[...events]
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((e) => ({ kind: 'event' as const, id: e.id, title: e.title, meta: friendlyDate(e.start), color: color(e.categoryId), icon: EVENT_ICON[e.type] })),
    ]
    const query = q.trim().toLowerCase()
    return query ? all.filter((r) => r.title.toLowerCase().includes(query)) : all
  }, [events, habits, categories, q])

  const total = events.length + habits.length
  if (!total) {
    return <p className="rounded-[18px] border border-dashed border-line px-4 py-4 text-sm text-faint">Add tasks, deadlines, periods or habits first, then link them here.</p>
  }

  const toggle = (kind: 'event' | 'habit', id: string) => {
    if (kind === 'event') onChange(eventIds.includes(id) ? eventIds.filter((x) => x !== id) : [...eventIds, id], habitIds)
    else onChange(eventIds, habitIds.includes(id) ? habitIds.filter((x) => x !== id) : [...habitIds, id])
  }

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
      {total > 6 && (
        <label className="flex items-center gap-2 border-b border-line px-4">
          <Search size={16} className="text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter…" className="min-h-11 flex-1 bg-transparent outline-none placeholder:text-faint" />
        </label>
      )}
      <ul className="max-h-64 overflow-y-auto overscroll-contain p-1.5">
        {rows.map((r) => {
          const on = r.kind === 'event' ? eventIds.includes(r.id) : habitIds.includes(r.id)
          const Icon = r.icon
          return (
            <li key={r.kind + r.id}>
              <Pressable
                pressScale={0.98}
                onClick={() => toggle(r.kind, r.id)}
                aria-pressed={on}
                className="flex min-h-12 w-full items-center gap-3 rounded-[14px] px-2.5 text-left hover:bg-surface"
                style={{ '--c': r.color } as React.CSSProperties}
              >
                <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-lg border transition-colors', on ? 'border-accent bg-accent text-accent-fg' : 'border-line-strong')}>
                  {on && <Check size={14} strokeWidth={3} />}
                </span>
                <Icon size={16} className="cat-text shrink-0" />
                <span className="min-w-0 flex-1 truncate text-sm">{r.title}</span>
                <span className="num shrink-0 text-xs text-faint">{r.meta}</span>
              </Pressable>
            </li>
          )
        })}
        {!rows.length && <li className="px-3 py-4 text-sm text-faint">Nothing matches.</li>}
      </ul>
    </div>
  )
}
