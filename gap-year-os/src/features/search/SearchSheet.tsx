import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EVENT_ICON, KIND_META } from '../../components/items/meta'
import { Pressable } from '../../components/ui/Pressable'
import { Sheet } from '../../components/ui/Sheet'
import { friendlyDate, today } from '../../lib/dates'
import { TYPE_LABEL } from '../../lib/events'
import { describeRecurrence } from '../../lib/recurrence'
import { useData } from '../../store/data'
import type { ItemRef } from '../../store/types'
import { useUI } from '../../store/ui'

type Result = { ref: ItemRef; title: string; meta: string; color: string; icon: React.ComponentType<{ size?: number; className?: string }>; past: boolean }

/** Search everything: titles, notes, descriptions and category names. */
export function SearchSheet() {
  const open = useUI((s) => s.searchOpen)
  const close = useUI((s) => s.closeSearch)
  const openEdit = useUI((s) => s.openEdit)
  const { events, habits, goals, categories } = useData()
  const [q, setQ] = useState('')

  const results = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return []
    const cat = (id: string) => categories.find((c) => c.id === id)
    const hit = (...texts: (string | undefined)[]) => texts.some((t) => t?.toLowerCase().includes(query))
    const t = today()
    const out: Result[] = []
    for (const g of goals) {
      if (hit(g.title, g.description, cat(g.categoryId)?.name))
        out.push({ ref: { kind: 'goal', id: g.id }, title: g.title, meta: g.status === 'done' ? 'Goal · achieved' : 'Goal', color: cat(g.categoryId)?.color ?? '#888', icon: KIND_META.goal.icon, past: false })
    }
    for (const h of habits) {
      if (hit(h.title, h.notes, cat(h.categoryId)?.name))
        out.push({ ref: { kind: 'habit', id: h.id }, title: h.title, meta: `Habit · ${describeRecurrence(h.recurrence)}`, color: cat(h.categoryId)?.color ?? '#888', icon: KIND_META.habit.icon, past: false })
    }
    for (const e of [...events].sort((a, b) => a.start.localeCompare(b.start))) {
      if (hit(e.title, e.notes, e.link, cat(e.categoryId)?.name))
        out.push({
          ref: { kind: 'event', id: e.id },
          title: e.title,
          meta: `${TYPE_LABEL[e.type]} · ${e.type === 'recurring' && e.recurrence ? describeRecurrence(e.recurrence) : friendlyDate(e.start)}${e.status === 'done' ? ' · done' : ''}`,
          color: cat(e.categoryId)?.color ?? '#888',
          icon: EVENT_ICON[e.type],
          past: (e.end ?? e.start) < t && e.type !== 'recurring',
        })
    }
    return out.slice(0, 60)
  }, [q, events, habits, goals, categories])

  return (
    <Sheet open={open} onClose={close} title="Search" size="lg">
      <div className="space-y-4 pb-2">
        <label className="field flex items-center gap-3">
          <Search size={18} className="text-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Goals, habits, deadlines, notes…"
            aria-label="Search"
            enterKeyHint="search"
            className="min-h-12 flex-1 bg-transparent outline-none placeholder:text-faint"
          />
        </label>
        {q.trim() && !results.length && <p className="px-1 py-6 text-center text-sm text-faint">Nothing found for “{q.trim()}”.</p>}
        {!q.trim() && <p className="px-1 py-6 text-center text-sm text-faint">Type to search everything you’ve added.</p>}
        <ul className="space-y-1">
          {results.map((r) => {
            const Icon = r.icon
            return (
              <li key={r.ref.kind + r.ref.id}>
                <Pressable
                  pressScale={0.98}
                  onClick={() => {
                    setQ('')
                    openEdit(r.ref)
                  }}
                  className="flex min-h-14 w-full items-center gap-3 rounded-[18px] px-3 text-left hover:bg-surface"
                  style={{ '--c': r.color, opacity: r.past ? 0.6 : 1 } as React.CSSProperties}
                >
                  <span className="cat-soft flex size-10 shrink-0 items-center justify-center rounded-[14px] border">
                    <Icon size={18} className="cat-text" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.title}</span>
                    <span className="num block truncate text-xs text-faint">{r.meta}</span>
                  </span>
                </Pressable>
              </li>
            )
          })}
        </ul>
      </div>
    </Sheet>
  )
}
