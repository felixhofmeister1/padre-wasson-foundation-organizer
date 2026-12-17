import { useReducedMotion } from 'framer-motion'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { toast } from '../../components/ui/toast'
import { cn } from '../../lib/cn'
import { addDays, daysBetween, fmt, friendlyDate, parseDate } from '../../lib/dates'
import { useCategoryLookup } from '../../lib/useCategories'
import { useData } from '../../store/data'
import type { DateStr } from '../../store/types'
import { useUI } from '../../store/ui'
import { buildLanes, clashRanges, computeRange, dayWidthFor, overlapSegments, toItems, type TLItem, type Zoom } from './layout'
import { LANE_HEAD, ROW_H, TimelineItem } from './TimelineItem'
import { useTimelineDrag, type DragMode } from './useDrag'

const AXIS_H = 62
const LANE_PAD = 10

export type TimelineHandle = { scrollToToday: (smooth?: boolean) => void }

/** The horizontal roadmap: one swim lane per category, scrollable in both directions. */
export const Timeline = forwardRef<TimelineHandle, { zoom: Zoom; showClashes: boolean; today: DateStr }>(function Timeline(
  { zoom, showClashes, today },
  ref,
) {
  const { events, goals, categories } = useData(useShallow((s) => ({ events: s.events, goals: s.goals, categories: s.categories })))
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const openCreate = useUI((s) => s.openCreate)
  const reduceMotion = useReducedMotion()

  const scroller = useRef<HTMLDivElement>(null)
  const parallax = useRef<HTMLDivElement>(null)
  const [viewWidth, setViewWidth] = useState(0)

  // Measure the visible width (zoom levels are relative to it).
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const ro = new ResizeObserver(() => setViewWidth(el.clientWidth))
    ro.observe(el)
    setViewWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const items = useMemo(() => toItems(events, goals), [events, goals])
  const range = useMemo(() => computeRange(items, today), [items, today])
  const totalDays = daysBetween(range.start, range.end) + 1
  const dw = dayWidthFor(zoom, viewWidth, totalDays)
  const width = totalDays * dw
  const x = useCallback((d: DateStr) => daysBetween(range.start, d) * dw, [range.start, dw])

  const lanes = useMemo(() => buildLanes(items, categories, x, dw, range.end), [items, categories, x, dw, range.end])
  const clashes = useMemo(() => clashRanges(items), [items])
  const overlaps = useMemo(() => new Map(items.map((i) => [i.key, overlapSegments(i, items)])), [items])

  const laneTops: number[] = []
  let lanesH = 0
  for (const lane of lanes) {
    laneTops.push(lanesH)
    lanesH += LANE_HEAD + lane.rows * ROW_H + LANE_PAD
  }

  // ---- editing by drag ----
  const commit = useCallback((item: TLItem, start: DateStr, end: DateStr) => {
    const s = useData.getState()
    if (item.ref.kind === 'goal') {
      const before = s.goals.find((g) => g.id === item.ref.id)?.targetDate
      s.updateGoal(item.ref.id, { targetDate: start })
      toast(`Target date: ${friendlyDate(start)}`, { label: 'Undo', onClick: () => useData.getState().updateGoal(item.ref.id, { targetDate: before }) })
      return
    }
    const e = s.events.find((ev) => ev.id === item.ref.id)
    if (!e) return
    const prev = { start: e.start, end: e.end }
    // Periods and repeats keep an end date; a multi-day event dragged down to one day becomes a single-day event.
    const keepEnd = e.type === 'period' || e.type === 'recurring'
    const next = item.bar ? { start, end: end > start ? end : keepEnd ? start : undefined } : { start, end: undefined }
    s.updateEvent(e.id, next)
    toast(item.bar ? `${fmt(start, 'd MMM')} → ${fmt(end, 'd MMM yyyy')}` : `Moved to ${friendlyDate(start)}`, {
      label: 'Undo',
      onClick: () => useData.getState().updateEvent(e.id, prev),
    })
  }, [])

  const { preview, begin, dragging } = useTimelineDrag({
    scroller,
    dayWidth: dw,
    onCommit: commit,
    onTap: (item) => openEdit(item.ref),
  })

  const keyMove = useCallback(
    (item: TLItem, days: number, mode: DragMode) => {
      if (mode === 'end') commit(item, item.start, addDays(item.end, days))
      else commit(item, addDays(item.start, days), addDays(item.end, days))
    },
    [commit],
  )

  // ---- scrolling ----
  const todayX = x(today) + dw * (new Date().getHours() / 24 + new Date().getMinutes() / 1440)
  const centre = useRef<DateStr | null>(null)

  const scrollToToday = useCallback(
    (smooth = true) => {
      const el = scroller.current
      if (!el) return
      el.scrollTo({ left: Math.max(0, todayX - el.clientWidth * 0.18), behavior: smooth && !reduceMotion ? 'smooth' : 'auto' })
    },
    [todayX, reduceMotion],
  )
  useImperativeHandle(ref, () => ({ scrollToToday }), [scrollToToday])

  // First show: put today near the left edge. After a zoom change: keep the same date in the middle.
  const firstLayout = useRef(true)
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || !viewWidth) return
    if (firstLayout.current) {
      firstLayout.current = false
      scrollToToday(false)
    } else if (centre.current) {
      el.scrollLeft = x(centre.current) - el.clientWidth / 2
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dw, viewWidth])

  // Remember the middle date, and move the big month names more slowly than the content (parallax).
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const onScroll = () => {
      centre.current = addDays(range.start, Math.round((el.scrollLeft + el.clientWidth / 2) / dw))
      if (parallax.current && !reduceMotion) parallax.current.style.transform = `translate3d(${el.scrollLeft * 0.35}px, 0, 0)`
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [range.start, dw, reduceMotion])

  // Tap an empty spot in a lane to add something there.
  const onLaneClick = (e: React.MouseEvent<HTMLDivElement>, categoryId: string) => {
    if (e.target !== e.currentTarget) return
    const rect = e.currentTarget.getBoundingClientRect()
    const date = addDays(range.start, Math.floor((e.clientX - rect.left) / dw))
    openCreate({ kind: 'period', categoryId, date, endDate: addDays(date, 29) })
  }

  // ---- axis ----
  const months = useMemo(() => {
    const out: { key: string; start: DateStr; label: string; short: string }[] = []
    const d = parseDate(range.start)
    d.setDate(1)
    while (true) {
      const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
      if (ds > range.end) break
      out.push({ key: ds, start: ds < range.start ? range.start : ds, label: fmt(ds, 'MMMM yyyy'), short: fmt(ds, 'MMM') })
      d.setMonth(d.getMonth() + 1)
    }
    return out
  }, [range.start, range.end])

  const days = useMemo(() => Array.from({ length: totalDays }, (_, i) => addDays(range.start, i)), [range.start, totalDays])
  const dayMode = dw >= 26 ? 'full' : dw >= 15 ? 'num' : dw >= 4 ? 'weeks' : 'none'

  return (
    <div
      ref={scroller}
      className="relative h-full overflow-auto overscroll-contain select-none [scrollbar-width:thin]"
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <div className="relative" style={{ width, minHeight: '100%' }}>
        {/* ---------------- axis (sticks to the top) ---------------- */}
        <div
          className="sticky top-0 z-20 border-b border-line"
          style={{ height: AXIS_H, background: 'color-mix(in oklab, var(--bg-elevated) 82%, transparent)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
        >
          {months.map((m, i) => {
            const left = x(m.start)
            const next = months[i + 1] ? x(months[i + 1].start) : width
            return (
              <div key={m.key} className="absolute top-0 h-7 border-l border-line" style={{ left, width: next - left }}>
                <span className="num sticky left-0 inline-block px-2.5 pt-2 text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-dim uppercase">
                  {next - left > 90 ? m.label : m.short}
                </span>
              </div>
            )
          })}
          <div className="absolute inset-x-0 top-7 h-[34px]">
            {dayMode !== 'none' &&
              days.map((d) => {
                const wd = parseDate(d).getDay()
                const isToday = d === today
                if (dayMode === 'weeks' && wd !== 1) return null
                return (
                  <div
                    key={d}
                    className={cn('num absolute top-0 flex h-full flex-col items-center justify-center text-[11px] leading-tight', isToday ? 'font-bold text-accent' : wd === 0 || wd === 6 ? 'text-faint' : 'text-dim')}
                    style={{ left: x(d), width: dayMode === 'weeks' ? dw * 7 : dw, alignItems: dayMode === 'weeks' ? 'flex-start' : 'center', paddingLeft: dayMode === 'weeks' ? 6 : 0 }}
                  >
                    {dayMode === 'full' && <span className="text-[9px] tracking-wider uppercase opacity-70">{fmt(d, 'EEEEEE')}</span>}
                    <span>{fmt(d, 'd')}</span>
                  </div>
                )
              })}
          </div>
          {/* Clash markers on the axis */}
          {showClashes &&
            clashes.map((c) => (
              <div
                key={c.start}
                className="clash-stripes absolute bottom-0 h-[5px] rounded-full"
                style={{ left: x(c.start), width: Math.max(6, x(c.end) + dw - x(c.start)), opacity: Math.min(1, 0.35 + c.count * 0.18) }}
                title={`${c.count} things overlap`}
              />
            ))}
          {/* Today marker on the axis */}
          <div className="pointer-events-none absolute top-0 bottom-0 z-10" style={{ left: todayX }}>
            <div className="today-glow absolute top-0 bottom-0 w-[2px] -translate-x-1/2 bg-accent shadow-[0_0_12px_2px_var(--accent)]" />
            <span className="num absolute top-[34px] left-0 -translate-x-1/2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold tracking-wider text-accent-fg uppercase shadow-[0_0_16px_var(--accent)]">
              Today
            </span>
          </div>
        </div>

        {/* ---------------- lanes ---------------- */}
        <div className="relative" style={{ height: lanesH }}>
          {/* Big month names drifting slower than the content (parallax). */}
          <div ref={parallax} className="pointer-events-none absolute inset-0 overflow-visible will-change-transform" aria-hidden>
            {/* Only when a month is wide enough to hold its big name. */}
            {dw * 28 >= 260 &&
              months.map((m) => (
              <span
                key={m.key}
                className="absolute top-3 text-[88px] leading-none font-bold tracking-tighter whitespace-nowrap text-fg opacity-[0.05] select-none"
                style={{ left: x(m.start) + 12 }}
              >
                {m.short}
              </span>
            ))}
          </div>

          {/* Weekend shading and day lines */}
          {dw >= 6 && (
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden
              style={{
                backgroundImage: [
                  `repeating-linear-gradient(90deg, transparent 0 ${dw * 5}px, color-mix(in oklab, var(--fg) 3%, transparent) ${dw * 5}px ${dw * 7}px)`,
                  dw >= 26 ? `repeating-linear-gradient(90deg, color-mix(in oklab, var(--fg) 4%, transparent) 0 1px, transparent 1px ${dw}px)` : '',
                ]
                  .filter(Boolean)
                  .join(','),
              }}
            />
          )}
          {/* Month lines */}
          {months.map((m) => (
            <div key={m.key} className="pointer-events-none absolute top-0 bottom-0 w-px bg-line" style={{ left: x(m.start) }} aria-hidden />
          ))}
          {lanes.map((lane, li) => (
            <div
              key={lane.category.id}
              className="absolute inset-x-0 border-b border-line/70"
              style={{ top: laneTops[li], height: LANE_HEAD + lane.rows * ROW_H + LANE_PAD, '--c': lane.category.color } as React.CSSProperties}
              onClick={(e) => onLaneClick(e, lane.category.id)}
            >
              {/* Lane label (stays at the left while scrolling) */}
              <div className="pointer-events-none sticky left-0 z-10 inline-flex h-[30px] items-center pl-3">
                <span
                  className="flex items-center gap-2 rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold tracking-wide whitespace-nowrap"
                  style={{ background: 'color-mix(in oklab, var(--bg-elevated) 80%, transparent)', backdropFilter: 'blur(8px)' }}
                >
                  <span className="cat-dot size-2 rounded-full" />
                  {lane.category.name}
                  {lane.items.length > 0 && <span className="num font-normal text-faint">{lane.items.length}</span>}
                </span>
              </div>
              {lane.items.map((item) => {
                const pv = preview && preview.key === item.key ? preview : undefined
                return (
                  <TimelineItem
                    key={item.key}
                    item={item}
                    color={cat(item.categoryId).color}
                    x={x}
                    dw={dw}
                    rangeEnd={range.end}
                    preview={pv}
                    lifted={dragging === item.key}
                    overlaps={overlaps.get(item.key) ?? []}
                    showClashes={showClashes}
                    begin={(e, mode) => begin(e, item, mode)}
                    onKeyMove={(d, mode) => keyMove(item, d, mode)}
                    onOpen={() => openEdit(item.ref)}
                  />
                )
              })}
            </div>
          ))}

          {/* The glowing "now" line */}
          <div className="pointer-events-none absolute top-0 bottom-0 z-[25]" style={{ left: todayX }} aria-hidden>
            <div className="today-glow absolute top-0 bottom-0 w-[2px] -translate-x-1/2 bg-accent shadow-[0_0_14px_2px_var(--accent)]" />
          </div>
        </div>
      </div>
    </div>
  )
})
