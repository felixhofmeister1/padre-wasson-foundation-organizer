import { motion } from 'framer-motion'
import { CalendarRange, Crosshair, Diamond, TriangleAlert } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ScreenHeader } from '../components/layout/ScreenHeader'
import { Button } from '../components/ui/Button'
import { Pressable } from '../components/ui/Pressable'
import { Segmented } from '../components/ui/Segmented'
import { clashPairs, computeRange, toItems, type Zoom } from '../features/timeline/layout'
import { Timeline, type TimelineHandle } from '../features/timeline/Timeline'
import { cn } from '../lib/cn'
import { fmt } from '../lib/dates'
import { useMediaQuery } from '../lib/useMediaQuery'
import { useToday } from '../lib/useToday'
import { useData } from '../store/data'
import { useTimelineView } from '../store/ui-timeline'
import { useUI } from '../store/ui'

const ZOOMS: { value: Zoom; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'full', label: 'Full' },
]

export function TimelineScreen({ onSearch }: { onSearch: () => void }) {
  const today = useToday()
  const { zoom, setZoom, showClashes, toggleClashes } = useTimelineView()
  const { events, goals } = useData(useShallow((s) => ({ events: s.events, goals: s.goals })))
  const openCreate = useUI((s) => s.openCreate)
  const timeline = useRef<TimelineHandle>(null)
  const touch = useMediaQuery('(pointer: coarse)')

  const items = useMemo(() => toItems(events, goals), [events, goals])
  const range = useMemo(() => computeRange(items, today), [items, today])
  const clashCount = useMemo(() => clashPairs(items), [items])

  const controls = (
    <>
      <Segmented value={zoom} onChange={setZoom} options={ZOOMS} size="sm" className="flex-1 md:w-[340px] md:flex-none" />
      <Pressable
        onClick={() => timeline.current?.scrollToToday()}
        aria-label="Jump to today"
        title="Jump to today"
        className="flex size-11 shrink-0 items-center justify-center rounded-[16px] border border-line bg-surface text-dim hover:text-fg"
      >
        <Crosshair size={18} />
      </Pressable>
      <Pressable
        onClick={toggleClashes}
        aria-pressed={showClashes}
        aria-label={`Highlight clashes (${clashCount})`}
        title="Highlight overlapping commitments"
        className={cn(
          'flex h-11 shrink-0 items-center gap-1.5 rounded-[16px] border px-3 text-sm font-medium transition-colors',
          showClashes && clashCount ? 'border-warn/40 bg-warn/10 text-warn' : 'border-line bg-surface text-dim hover:text-fg',
        )}
      >
        <TriangleAlert size={17} />
        <span className="num">{clashCount}</span>
      </Pressable>
    </>
  )

  return (
    <div className="flex h-[100dvh] flex-col px-4 pt-[calc(env(safe-area-inset-top)+28px)] pb-[calc(env(safe-area-inset-bottom)+96px)] md:px-8 md:pt-[calc(env(safe-area-inset-top)+40px)] md:pb-6">
      <ScreenHeader
        title="Timeline"
        eyebrow={`${fmt(range.start, 'MMM yyyy')} → ${fmt(range.end, 'MMM yyyy')}`}
        right={<div className="hidden items-center gap-2 md:flex">{controls}</div>}
        onSearch={onSearch}
      />
      <div className="-mt-2 mb-3 flex items-center gap-2 md:hidden">{controls}</div>

      <div className="glass relative min-h-0 flex-1 overflow-hidden rounded-[28px]">
        <Timeline ref={timeline} zoom={zoom} showClashes={showClashes} today={today} />
        {items.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 pt-16">
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="glass-strong pointer-events-auto max-w-sm rounded-[28px] p-6 text-center"
              style={{ background: 'color-mix(in oklab, var(--bg-elevated) 88%, transparent)' }}
            >
              <h3 className="text-lg font-semibold tracking-tight text-balance">Your roadmap is empty</h3>
              <p className="mt-2 text-sm leading-relaxed text-dim">
                Add periods like an internship or a course, and deadlines like applications. They appear here in
                their category’s lane.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <Button variant="primary" icon={CalendarRange} onClick={() => openCreate({ kind: 'period' })}>
                  Add a period
                </Button>
                <Button icon={Diamond} onClick={() => openCreate({ kind: 'deadline' })}>
                  Add a deadline
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
      {items.length > 0 && (
        <p className="mt-2.5 hidden pr-24 pl-2 text-xs text-faint md:block">
          {touch ? 'Press and hold a bar or diamond, then drag to move it. Drag the ends of a bar to change dates.' : 'Drag bars and diamonds to move them; drag the ends of a bar to change dates.'} Tap an empty spot to add something there.
        </p>
      )}
    </div>
  )
}
