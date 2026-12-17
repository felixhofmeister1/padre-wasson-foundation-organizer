import { AnimatePresence, motion } from 'framer-motion'
import { CalendarPlus, ChevronLeft, ChevronRight, Crosshair } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Screen } from '../components/layout/Screen'
import { ScreenHeader } from '../components/layout/ScreenHeader'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { DaySheet } from '../features/week/DaySheet'
import { useWeekData } from '../features/week/useWeekData'
import { DayCard, DayColumn, SpanRow, WeeklyRow } from '../features/week/WeekView'
import { addDays, daysBetween, fmt, startOfWeek } from '../lib/dates'
import { useIsWide } from '../lib/useMediaQuery'
import { useToday } from '../lib/useToday'
import type { DateStr } from '../store/types'
import { useUI } from '../store/ui'

/** "This week", "Next week", "In 3 weeks", "2 weeks ago"… */
function weekName(offset: number): string {
  if (offset === 0) return 'This week'
  if (offset === 1) return 'Next week'
  if (offset === -1) return 'Last week'
  return offset > 0 ? `In ${offset} weeks` : `${-offset} weeks ago`
}

function rangeLabel(mon: DateStr, sun: DateStr): string {
  if (fmt(mon, 'MMM') === fmt(sun, 'MMM')) return `${fmt(mon, 'd')}–${fmt(sun, 'd MMM yyyy')}`
  if (fmt(mon, 'yyyy') === fmt(sun, 'yyyy')) return `${fmt(mon, 'd MMM')} – ${fmt(sun, 'd MMM yyyy')}`
  return `${fmt(mon, 'd MMM yyyy')} – ${fmt(sun, 'd MMM yyyy')}`
}

export function WeekScreen({ onSearch }: { onSearch: () => void }) {
  const day = useToday()
  const wide = useIsWide()
  const [anchor, setAnchor] = useState<DateStr>(() => startOfWeek(day))
  const [direction, setDirection] = useState(0)
  const [openDay, setOpenDay] = useState<DateStr | null>(null)
  const openCreate = useUI((s) => s.openCreate)
  const editor = useUI((s) => s.editor)
  const week = useWeekData(anchor)
  const offset = Math.round(daysBetween(startOfWeek(day), anchor) / 7)

  // The editor opens on top of everything, so close the day sheet first.
  useEffect(() => {
    if (editor) setOpenDay(null)
  }, [editor])

  const go = (n: number) => {
    setDirection(n)
    setAnchor((a) => (n === 0 ? startOfWeek(day) : addDays(a, 7 * n)))
  }

  // Arrow keys switch weeks on a keyboard (but not while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [role="dialog"]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const empty = week.count === 0 && week.weekly.length === 0 && week.days.every((d) => d.habits.length === 0)

  return (
    <Screen>
      <ScreenHeader
        eyebrow={
          <>
            W{fmt(anchor, 'I')} <span className="text-faint/60">·</span> {rangeLabel(week.mon, week.sun)}
          </>
        }
        title={weekName(offset)}
        right={
          <>
            {offset !== 0 && <IconButton icon={Crosshair} label="Back to this week" onClick={() => go(0)} />}
            <div className="glass flex rounded-full">
              <IconButton icon={ChevronLeft} label="Previous week" onClick={() => go(-1)} />
              <IconButton icon={ChevronRight} label="Next week" onClick={() => go(1)} />
            </div>
          </>
        }
        onSearch={onSearch}
      />

      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.div
          key={anchor}
          custom={direction}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * 40 }),
            show: { opacity: 1, x: 0 },
            leave: (d: number) => ({ opacity: 0, x: d * -40 }),
          }}
          initial="enter"
          animate="show"
          exit="leave"
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        >
          {empty && (
            <Card className="mb-5 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-[18px] bg-accent/15 text-accent">
                <CalendarPlus size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[17px] font-semibold">Nothing planned {offset === 0 ? 'this week' : 'for this week'}</h2>
                <p className="mt-0.5 text-sm text-dim">Tap any day to add something there, like a lecture, a shift or a deadline.</p>
              </div>
              <Button variant="primary" icon={CalendarPlus} onClick={() => openCreate({ kind: 'event', date: offset === 0 ? day : week.mon })}>
                Plan something
              </Button>
            </Card>
          )}

          {week.spans.length > 0 && (
            <>
              <h2 className="label mb-2 px-1">Running this week</h2>
              <SpanRow spans={week.spans} mon={week.mon} sun={week.sun} columns={wide} />
            </>
          )}
          {week.weekly.length > 0 && (
            <>
              <h2 className="label mb-2 px-1">Each week</h2>
              <WeeklyRow items={week.weekly} />
            </>
          )}

          {wide ? (
            <div className="grid grid-cols-7 gap-1 lg:gap-2">
              {week.days.map((d) => (
                <DayColumn key={d.date} day={d} today={day} onOpenDay={setOpenDay} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {week.days.map((d) => (
                <DayCard key={d.date} day={d} today={day} onOpenDay={setOpenDay} />
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <DaySheet date={openDay} onClose={() => setOpenDay(null)} />
    </Screen>
  )
}
