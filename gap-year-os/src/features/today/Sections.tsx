import { motion } from 'framer-motion'
import { AlertTriangle, CalendarClock, Check, CornerUpRight, Pin, PinOff, Plus, Repeat } from 'lucide-react'
import { useState } from 'react'
import { EVENT_ICON } from '../../components/items/meta'
import { Card, SectionTitle } from '../../components/ui/Card'
import { Pressable } from '../../components/ui/Pressable'
import { Sheet } from '../../components/ui/Sheet'
import { cn } from '../../lib/cn'
import { fmt, friendlyDate, relativeDays, today } from '../../lib/dates'
import { TYPE_LABEL, byDateTime, statusOn } from '../../lib/events'
import { useCategoryLookup } from '../../lib/useCategories'
import { useData } from '../../store/data'
import type { DateStr, PlanEvent } from '../../store/types'
import { useUI } from '../../store/ui'
import { postpone, toggleEventDone } from '../actions'

const catStyle = (color: string) => ({ '--c': color }) as React.CSSProperties

// ---------------------------------------------------------------------------
// Countdown cards

export function Countdowns({ items, day }: { items: { event: PlanEvent; days: number }[]; day: DateStr }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const [picking, setPicking] = useState(false)
  const canPin = useData((s) => s.events.some((e) => e.type !== 'recurring' && e.type !== 'task' && e.start >= day))
  if (!items.length && !canPin) return null

  return (
    <section>
      <SectionTitle>Countdowns</SectionTitle>
      {/* A swipeable row on phone and iPad; a neat grid in the desktop side column. */}
      <div className="-mx-5 overflow-x-auto px-5 pb-2 no-scrollbar md:-mx-8 md:px-8 lg:mx-0 lg:overflow-visible lg:px-0">
        <div className="flex w-max gap-3 lg:grid lg:w-auto lg:grid-cols-2">
          {items.map(({ event: e, days }, i) => {
            const c = cat(e.categoryId)
            return (
              <motion.div
                key={e.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 300, damping: 26 }}
              >
                <Pressable
                  onClick={() => openEdit({ kind: 'event', id: e.id })}
                  pressScale={0.97}
                  className="glass relative flex h-[168px] w-[168px] flex-col overflow-hidden rounded-[26px] p-4 text-left lg:w-full"
                  style={{ ...catStyle(c.color), boxShadow: `var(--glass-highlight), var(--shadow), 0 0 44px -18px ${c.color}` }}
                >
                  <div className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full opacity-25 blur-2xl" style={{ background: c.color }} />
                  <div className="num cat-text relative text-[52px] leading-none font-semibold tracking-tighter">
                    {days === 0 ? '0' : days}
                  </div>
                  <div className="num relative mt-1 text-[11px] tracking-[0.14em] text-faint uppercase">
                    {days === 0 ? 'today' : days === 1 ? 'day left' : 'days left'}
                  </div>
                  <div className="relative mt-auto line-clamp-2 text-sm leading-snug font-medium">{e.title}</div>
                  <div className="num relative mt-1 text-[11px] text-faint">{fmt(e.start, 'EEE d MMM')}</div>
                </Pressable>
              </motion.div>
            )
          })}
          {canPin && (
            <Pressable
              onClick={() => setPicking(true)}
              pressScale={0.97}
              className="flex h-[168px] w-[132px] flex-col items-center justify-center gap-2 rounded-[26px] border border-dashed border-line-strong text-sm text-faint hover:text-dim lg:w-full"
            >
              <Pin size={20} />
              {items.length ? 'Pin another' : 'Pin a countdown'}
            </Pressable>
          )}
        </div>
      </div>
      <PinPicker open={picking} onClose={() => setPicking(false)} day={day} />
    </section>
  )
}

/** Pick which deadlines, events or periods get a countdown card. */
function PinPicker({ open, onClose, day }: { open: boolean; onClose: () => void; day: DateStr }) {
  const events = useData((s) => s.events)
  const update = useData((s) => s.updateEvent)
  const cat = useCategoryLookup()
  const list = events.filter((e) => e.type !== 'recurring' && e.type !== 'task' && e.start >= day).sort(byDateTime)
  return (
    <Sheet open={open} onClose={onClose} title="Countdowns" size="sm">
      <p className="mb-3 px-1 text-sm text-dim">Pin anything coming up to see the days remaining on Today.</p>
      <ul className="space-y-1">
        {list.map((e) => {
          const Icon = EVENT_ICON[e.type]
          return (
            <li key={e.id}>
              <Pressable
                pressScale={0.98}
                onClick={() => update(e.id, { pinned: e.pinned ? undefined : true })}
                aria-pressed={!!e.pinned}
                className="flex min-h-14 w-full items-center gap-3 rounded-[18px] px-3 text-left hover:bg-surface"
                style={catStyle(cat(e.categoryId).color)}
              >
                <Icon size={18} className="cat-text shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{e.title}</span>
                  <span className="num block text-xs text-faint">
                    {friendlyDate(e.start)} · {relativeDays(e.start, day)}
                  </span>
                </span>
                <span className={cn('flex size-10 items-center justify-center rounded-full', e.pinned ? 'bg-accent text-accent-fg' : 'text-faint')}>
                  {e.pinned ? <Pin size={17} /> : <PinOff size={17} />}
                </span>
              </Pressable>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Up next

export function UpNext({ items, day }: { items: PlanEvent[]; day: DateStr }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const openCreate = useUI((s) => s.openCreate)
  return (
    <section>
      <SectionTitle>Up next</SectionTitle>
      <Card className="p-2">
        {!items.length ? (
          <Pressable
            onClick={() => openCreate({ kind: 'deadline' })}
            className="flex min-h-16 w-full items-center gap-3 rounded-[18px] px-3 text-left text-sm text-faint hover:text-dim"
          >
            <span className="flex size-10 items-center justify-center rounded-[14px] border border-dashed border-line-strong">
              <Plus size={18} />
            </span>
            Nothing coming up. Add an event or deadline.
          </Pressable>
        ) : (
          <ul>
            {items.map((e) => {
              const c = cat(e.categoryId)
              const Icon = EVENT_ICON[e.type]
              return (
                <li key={e.id}>
                  <Pressable
                    pressScale={0.985}
                    onClick={() => openEdit({ kind: 'event', id: e.id })}
                    className="flex min-h-16 w-full items-center gap-3.5 rounded-[18px] px-2.5 py-2 text-left hover:bg-surface"
                    style={catStyle(c.color)}
                  >
                    <span className="cat-soft flex size-12 shrink-0 flex-col items-center justify-center rounded-[16px] border">
                      <span className="num text-[10px] leading-none tracking-wider text-faint uppercase">{fmt(e.start, 'MMM')}</span>
                      <span className="num cat-text text-lg leading-tight font-semibold">{fmt(e.start, 'd')}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{e.title}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-faint">
                        <Icon size={12} className="cat-text" />
                        {TYPE_LABEL[e.type]}
                        {e.time && <span className="num">· {e.time}</span>}
                      </span>
                    </span>
                    <span className="num shrink-0 text-xs text-dim">{relativeDays(e.start, day)}</span>
                  </Pressable>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Overdue

export function Overdue({ items, day }: { items: PlanEvent[]; day: DateStr }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  if (!items.length) return null
  return (
    <section>
      <SectionTitle right={<span className="num text-xs text-warn">{items.length}</span>}>
        <span className="flex items-center gap-1.5 text-warn">
          <AlertTriangle size={13} /> Overdue
        </span>
      </SectionTitle>
      <Card className="border-warn/25 p-2">
        <ul>
          {items.map((e) => {
            const c = cat(e.categoryId)
            const Icon = EVENT_ICON[e.type]
            return (
              <motion.li key={e.id} layout="position" exit={{ opacity: 0 }} className="flex items-center gap-1" style={catStyle(c.color)}>
                <Pressable
                  pressScale={0.985}
                  onClick={() => openEdit({ kind: 'event', id: e.id })}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-[18px] px-2.5 text-left hover:bg-surface"
                >
                  <Icon size={18} className="cat-text shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.title}</span>
                    <span className="num block truncate text-xs text-warn/90">
                      {TYPE_LABEL[e.type]} · {relativeDays(e.start, day)}
                      <span className="hidden sm:inline"> · {fmt(e.start, 'EEE d MMM')}</span>
                    </span>
                  </span>
                </Pressable>
                <Pressable
                  onClick={() => postpone(e.id, day)}
                  aria-label={`Move ${e.title} to today`}
                  className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-dim hover:bg-surface-strong hover:text-fg"
                >
                  <CornerUpRight size={16} /> <span className="hidden sm:inline">Today</span>
                </Pressable>
                <Pressable
                  onClick={() => toggleEventDone(e.id)}
                  aria-label={`Mark ${e.title} done`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-dim hover:bg-surface-strong hover:text-success"
                >
                  <Check size={18} />
                </Pressable>
              </motion.li>
            )
          })}
        </ul>
      </Card>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Today's schedule and ongoing periods

export function Schedule({
  items,
  ongoing,
  day,
}: {
  items: PlanEvent[]
  ongoing: { event: PlanEvent; dayNo: number; total: number }[]
  day: DateStr
}) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  if (!items.length && !ongoing.length) return null
  return (
    <section>
      <SectionTitle>{day === today() ? 'Today’s schedule' : 'Schedule'}</SectionTitle>
      <Card className="p-2">
        {ongoing.length > 0 && (
          <div className={cn('grid gap-2 p-1.5', ongoing.length > 1 && 'sm:grid-cols-2')}>
            {ongoing.map(({ event: e, dayNo, total }) => {
              const c = cat(e.categoryId)
              return (
                <Pressable
                  key={e.id}
                  pressScale={0.98}
                  onClick={() => openEdit({ kind: 'event', id: e.id })}
                  className="cat-soft rounded-[18px] border px-3.5 py-3 text-left"
                  style={catStyle(c.color)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{e.title}</span>
                    <span className="num shrink-0 text-xs text-dim">
                      day {dayNo}/{total}
                    </span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full" style={{ width: `${(dayNo / total) * 100}%`, background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
                  </div>
                </Pressable>
              )
            })}
          </div>
        )}
        <ul>
          {items.map((e) => {
            const c = cat(e.categoryId)
            const done = statusOn(e, day) === 'done'
            return (
              <li key={e.id}>
                <Pressable
                  pressScale={0.985}
                  onClick={() => openEdit({ kind: 'event', id: e.id }, day)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-[18px] px-2.5 text-left hover:bg-surface"
                  style={catStyle(c.color)}
                >
                  <span className="num w-14 shrink-0 text-sm text-dim">{e.time ?? 'all day'}</span>
                  <span className="h-8 w-[3px] shrink-0 rounded-full" style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate font-medium', done && 'text-faint line-through')}>{e.title}</span>
                    <span className="flex items-center gap-1.5 text-xs text-faint">
                      {e.type === 'recurring' ? <Repeat size={12} /> : <CalendarClock size={12} />}
                      {c.name}
                      {e.endTime && <span className="num">· until {e.endTime}</span>}
                    </span>
                  </span>
                </Pressable>
              </li>
            )
          })}
        </ul>
      </Card>
    </section>
  )
}
