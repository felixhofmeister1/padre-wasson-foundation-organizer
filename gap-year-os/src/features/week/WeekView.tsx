import { motion } from 'framer-motion'
import { ChevronRight, Plus, Repeat } from 'lucide-react'
import { EVENT_ICON } from '../../components/items/meta'
import { Card } from '../../components/ui/Card'
import { Pressable } from '../../components/ui/Pressable'
import { cn } from '../../lib/cn'
import { daysBetween, fmt, maxDate, minDate } from '../../lib/dates'
import { lastDay } from '../../lib/events'
import { describeRecurrence } from '../../lib/recurrence'
import { useCategoryLookup } from '../../lib/useCategories'
import type { DateStr, PlanEvent } from '../../store/types'
import { useUI } from '../../store/ui'
import type { DayData } from './useWeekData'

const catStyle = (color: string) => ({ '--c': color }) as React.CSSProperties

/** Bars for periods running through the week, laid out on the same 7-column grid as the days. */
export function SpanRow({ spans, mon, sun, columns }: { spans: PlanEvent[]; mon: DateStr; sun: DateStr; columns: boolean }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  if (!spans.length) return null
  return (
    <div className={cn('mb-4 gap-1.5', columns ? 'grid grid-cols-7' : 'flex flex-col')}>
      {spans.map((e) => {
        const c = cat(e.categoryId)
        const from = daysBetween(mon, maxDate(e.start, mon))
        const to = daysBetween(mon, minDate(lastDay(e), sun))
        const startsBefore = e.start < mon
        const endsAfter = lastDay(e) > sun
        return (
          <Pressable
            key={e.id}
            pressScale={0.98}
            onClick={() => openEdit({ kind: 'event', id: e.id })}
            className={cn(
              'flex min-h-10 min-w-0 items-center gap-2 overflow-hidden border px-3 text-left text-[13px] font-medium',
              startsBefore ? 'rounded-l-md' : 'rounded-l-full',
              endsAfter ? 'rounded-r-md' : 'rounded-r-full',
            )}
            style={{
              ...catStyle(c.color),
              gridColumn: columns ? `${from + 1} / ${to + 2}` : undefined,
              background: `linear-gradient(90deg, color-mix(in oklab, ${c.color} 30%, transparent), color-mix(in oklab, ${c.color} 16%, transparent))`,
              borderColor: `color-mix(in oklab, ${c.color} 50%, transparent)`,
              boxShadow: `0 0 20px -10px ${c.color}`,
            }}
          >
            <span className="min-w-0 truncate">{e.title}</span>
            <span className={cn('num ml-auto shrink-0 text-[11px] text-dim', columns && to - from < 3 && 'hidden')}>
              {startsBefore ? '‹ ' : ''}
              {fmt(e.start, 'd MMM')} – {fmt(lastDay(e), 'd MMM')}
              {endsAfter ? ' ›' : ''}
            </span>
          </Pressable>
        )
      })}
    </div>
  )
}

/** "Gym 3× a week" style repeats, shown once for the whole week. */
export function WeeklyRow({ items }: { items: PlanEvent[] }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  if (!items.length) return null
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {items.map((e) => {
        const c = cat(e.categoryId)
        return (
          <Pressable
            key={e.id}
            onClick={() => openEdit({ kind: 'event', id: e.id })}
            className="cat-soft flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium"
            style={catStyle(c.color)}
          >
            <Repeat size={14} className="cat-text" />
            {e.title}
            <span className="num text-[11px] text-dim">{e.recurrence && describeRecurrence(e.recurrence)}</span>
          </Pressable>
        )
      })}
    </div>
  )
}

/** One item in a day. */
function Chip({ event: e, done, date, compact }: { event: PlanEvent; done: boolean; date: DateStr; compact: boolean }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const c = cat(e.categoryId)
  const Icon = EVENT_ICON[e.type]
  return (
    <Pressable
      pressScale={0.97}
      onClick={(ev) => {
        ev.stopPropagation()
        openEdit({ kind: 'event', id: e.id }, date)
      }}
      className={cn(
        'relative w-full overflow-hidden border text-left transition-opacity',
        compact ? 'rounded-[14px] py-1.5 pr-1.5 pl-2.5 lg:py-2 lg:pl-3' : 'flex min-h-14 items-center gap-3 rounded-[18px] py-2 pr-3 pl-4',
        done && 'opacity-50',
      )}
      style={{
        ...catStyle(c.color),
        background: `color-mix(in oklab, ${c.color} ${e.type === 'recurring' ? 8 : 13}%, transparent)`,
        borderColor: `color-mix(in oklab, ${c.color} ${e.type === 'recurring' ? 20 : 32}%, transparent)`,
      }}
    >
      <span className={cn('absolute inset-y-2 w-[3px] rounded-full', compact ? 'left-[3px] lg:left-1' : 'left-1')} style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
      {compact ? (
        <>
          <span className="num flex items-center gap-1 text-[10.5px] text-dim">
            <Icon size={11} className="cat-text shrink-0" />
            {e.time ?? (e.type === 'deadline' ? 'due' : null)}
          </span>
          <span
            lang="en"
            className={cn('mt-0.5 line-clamp-3 text-[12px] leading-snug font-medium break-words hyphens-auto lg:text-[13px]', done && 'line-through')}
          >
            {e.title}
          </span>
        </>
      ) : (
        <>
          <span className="num w-12 shrink-0 text-[12px] text-dim">{e.time ?? (e.type === 'deadline' ? 'due' : 'all day')}</span>
          <span className="min-w-0 flex-1">
            <span className={cn('block truncate text-[15px] font-medium', done && 'line-through')}>{e.title}</span>
            <span className="flex items-center gap-1.5 text-xs text-faint">
              <Icon size={12} className="cat-text" />
              {c.name}
              {e.endTime && <span className="num">· until {e.endTime}</span>}
            </span>
          </span>
        </>
      )}
    </Pressable>
  )
}

/** Dots for the day's habits (filled = done) and a count; tapping opens the day. */
function HabitSummary({ day, onOpen, compact }: { day: DayData; onOpen: () => void; compact: boolean }) {
  const cat = useCategoryLookup()
  if (!day.habits.length) return null
  const counted = day.habits.filter((h) => !h.skipped)
  const done = counted.filter((h) => h.done).length
  const all = counted.length > 0 && done === counted.length
  return (
    <Pressable
      pressScale={0.97}
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
      aria-label={`Daily goals: ${done} of ${counted.length} done. Open day.`}
      className={cn(
        'flex w-full items-center gap-2 rounded-[14px] border border-line bg-surface text-left',
        compact ? 'flex-col items-start px-2.5 py-2' : 'min-h-12 px-4',
        all && 'border-success/40 bg-success/10',
      )}
    >
      <span className={cn('num text-[11px] text-dim', all && 'text-success')}>
        Goals {done}/{counted.length}
      </span>
      <span className={cn('flex flex-wrap gap-1', !compact && 'ml-auto')}>
        {day.habits.map(({ habit, done, skipped }) => {
          const color = cat(habit.categoryId).color
          return (
            <span
              key={habit.id}
              title={habit.title}
              className={cn('size-2.5 rounded-full border-[1.5px]', skipped && 'border-dashed opacity-40')}
              style={{ borderColor: color, background: done ? color : 'transparent', boxShadow: done ? `0 0 6px ${color}` : undefined }}
            />
          )
        })}
      </span>
      {!compact && <ChevronRight size={16} className="text-faint" />}
    </Pressable>
  )
}

/** A day as a column (iPad/desktop). */
export function DayColumn({ day, today, onOpenDay }: { day: DayData; today: DateStr; onOpenDay: (d: DateStr) => void }) {
  const openCreate = useUI((s) => s.openCreate)
  const isToday = day.date === today
  const past = day.date < today
  return (
    <motion.div
      layout
      className={cn(
        'glass group flex min-h-[440px] flex-col rounded-[20px] p-1 transition-opacity lg:rounded-[22px] lg:p-1.5',
        isToday && 'border-accent/50 shadow-[0_0_40px_-14px_var(--accent)]',
        past && 'opacity-70',
      )}
    >
      <Pressable
        onClick={() => onOpenDay(day.date)}
        pressScale={0.97}
        className="flex flex-col items-center rounded-[18px] py-2.5 hover:bg-surface"
        aria-label={`Open ${fmt(day.date, 'EEEE d MMMM')}`}
      >
        <span className={cn('num text-[11px] tracking-[0.16em] uppercase', isToday ? 'text-accent' : 'text-faint')}>{fmt(day.date, 'EEE')}</span>
        <span className={cn('num text-2xl leading-tight font-semibold', isToday && 'text-accent')}>{fmt(day.date, 'd')}</span>
      </Pressable>
      <div className="flex flex-1 flex-col gap-1.5">
        {day.items.map(({ event, done }) => (
          <Chip key={event.id} event={event} done={done} date={day.date} compact />
        ))}
        <HabitSummary day={day} onOpen={() => onOpenDay(day.date)} compact />
        {/* The empty space below is a big "add on this day" button. */}
        <Pressable
          pressScale={0.98}
          onClick={() => openCreate({ kind: 'task', date: day.date })}
          aria-label={`Add something on ${fmt(day.date, 'EEEE d MMMM')}`}
          className="flex min-h-14 flex-1 items-start justify-center rounded-[14px] pt-3 text-faint opacity-50 transition-opacity hover:bg-surface hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-60"
        >
          <Plus size={18} />
        </Pressable>
      </div>
    </motion.div>
  )
}

/** A day as a card in the phone list. */
export function DayCard({ day, today, onOpenDay }: { day: DayData; today: DateStr; onOpenDay: (d: DateStr) => void }) {
  const openCreate = useUI((s) => s.openCreate)
  const isToday = day.date === today
  const past = day.date < today
  const empty = !day.items.length && !day.habits.length
  return (
    <Card className={cn('p-2', isToday && 'border-accent/50 shadow-[0_0_40px_-16px_var(--accent)]', past && 'opacity-70')}>
      <div className="flex items-center gap-1">
        <Pressable
          onClick={() => onOpenDay(day.date)}
          pressScale={0.98}
          className="flex min-h-12 flex-1 items-center gap-3 rounded-[16px] px-3 text-left"
        >
          <span className={cn('num text-2xl font-semibold', isToday && 'text-accent')}>{fmt(day.date, 'd')}</span>
          <span>
            <span className={cn('block text-[15px] font-semibold', isToday && 'text-accent')}>{fmt(day.date, 'EEEE')}</span>
            <span className="num block text-[11px] tracking-wider text-faint uppercase">{isToday ? 'Today' : fmt(day.date, 'MMMM')}</span>
          </span>
        </Pressable>
        <Pressable
          onClick={() => openCreate({ kind: 'task', date: day.date })}
          aria-label={`Add something on ${fmt(day.date, 'EEEE d MMMM')}`}
          className="flex size-11 items-center justify-center rounded-full text-faint hover:bg-surface-strong hover:text-fg"
        >
          <Plus size={20} />
        </Pressable>
      </div>
      {!empty && (
        <div className="space-y-1.5 px-1 pt-1 pb-1">
          {day.items.map(({ event, done }) => (
            <Chip key={event.id} event={event} done={done} date={day.date} compact={false} />
          ))}
          <HabitSummary day={day} onOpen={() => onOpenDay(day.date)} compact={false} />
        </div>
      )}
      {empty && (
        <Pressable
          onClick={() => openCreate({ kind: 'task', date: day.date })}
          className="mx-1 mb-1 flex min-h-11 w-[calc(100%-8px)] items-center rounded-[14px] border border-dashed border-line px-4 text-sm text-faint"
        >
          Nothing planned · tap to add
        </Pressable>
      )}
    </Card>
  )
}

