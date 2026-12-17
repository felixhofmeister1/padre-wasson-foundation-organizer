import { Check, Flag, Repeat } from 'lucide-react'
import { memo } from 'react'
import { cn } from '../../lib/cn'
import { daysBetween, fmt } from '../../lib/dates'
import type { DateStr } from '../../store/types'
import { NARROW_BAR, type Placed } from './layout'
import type { DragMode } from './useDrag'

export const ROW_H = 42
export const LANE_HEAD = 30
const BAR_H = 32

type Props = {
  item: Placed
  color: string
  x: (d: DateStr) => number
  dw: number
  rangeEnd: DateStr
  /** Dates while being dragged. */
  preview?: { start: DateStr; end: DateStr }
  lifted: boolean
  overlaps: { start: DateStr; end: DateStr }[]
  showClashes: boolean
  begin: (e: React.PointerEvent, mode: DragMode) => void
  onKeyMove: (days: number, mode: DragMode) => void
  onOpen: () => void
}

/** One bar (period, multi-day event, recurring) or marker (deadline, event, task, goal milestone). */
export const TimelineItem = memo(function TimelineItem(p: Props) {
  const { item, color, x, dw, preview, lifted } = p
  const start = preview?.start ?? item.start
  const end = preview?.end ?? item.end
  const top = LANE_HEAD + item.row * ROW_H + (ROW_H - BAR_H) / 2
  const style = { '--c': color } as React.CSSProperties

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      p.onOpen()
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      const days = e.key === 'ArrowLeft' ? -1 : 1
      p.onKeyMove(days, e.shiftKey && item.resizable ? 'end' : 'move')
    }
  }

  const label = `${item.title}, ${fmt(start, 'd MMM')}${item.bar ? ` to ${fmt(end, 'd MMM yyyy')}` : ''}`

  if (item.bar) {
    const left = x(start)
    const right = item.openEnded ? x(p.rangeEnd) + dw : x(end) + dw
    const width = Math.max(14, right - left)
    const showHandles = item.resizable && width >= 44
    const recurring = item.shape === 'recurring'
    const days = daysBetween(start, end) + 1
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={label}
        title={label}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => p.begin(e, 'move')}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          'tl-item group absolute flex items-center rounded-full border transition-[box-shadow,transform,opacity] duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-fg/70',
          item.draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
          lifted && 'z-30 scale-[1.03]',
          item.done && 'opacity-45',
        )}
        style={{
          ...style,
          top,
          left,
          width,
          height: BAR_H,
          touchAction: 'pan-x pan-y',
          background: recurring
            ? `repeating-linear-gradient(135deg, color-mix(in oklab, ${color} 22%, transparent) 0 6px, color-mix(in oklab, ${color} 10%, transparent) 6px 12px)`
            : `linear-gradient(90deg, color-mix(in oklab, ${color} 38%, transparent), color-mix(in oklab, ${color} 20%, transparent))`,
          borderColor: `color-mix(in oklab, ${color} ${recurring ? 35 : 60}%, transparent)`,
          boxShadow: lifted
            ? `0 0 0 1px ${color}, 0 12px 36px -8px ${color}`
            : `inset 0 1px 0 rgba(255,255,255,.14), 0 0 22px -10px ${color}`,
          maskImage: item.openEnded ? 'linear-gradient(90deg, black 85%, transparent)' : undefined,
        }}
      >
        {/* Clash: an amber striped underline on the overlapping stretch. */}
        {p.showClashes &&
          p.overlaps.map((o) => (
            <span
              key={o.start}
              aria-hidden
              className="clash-stripes pointer-events-none absolute -bottom-[1px] h-[5px] rounded-full"
              style={{ left: Math.max(6, x(o.start) - left), width: Math.max(6, Math.min(width - 12, x(o.end) + dw - x(o.start))) }}
            />
          ))}
        {/* The label (and the date bubble while dragging) stays visible while the bar scrolls past the left edge. */}
        <span className="pointer-events-none sticky left-2 flex max-w-full min-w-0">
          <span className="flex min-w-0 items-center gap-1.5 overflow-hidden px-3 text-[13px] font-medium whitespace-nowrap text-fg">
            {recurring && <Repeat size={13} className="cat-text shrink-0" />}
            {item.done && <Check size={13} className="shrink-0" />}
            {width >= NARROW_BAR && <span className="truncate">{item.title}</span>}
            {width > 160 && <span className="num shrink-0 text-[11px] text-dim">{item.sub ?? `${days}d`}</span>}
          </span>
          {lifted && width >= NARROW_BAR && <DateBubble start={start} end={end} align="start" />}
        </span>
        {width < NARROW_BAR && (
          <span className="pointer-events-none absolute left-full ml-2 max-w-[170px] truncate text-[12.5px] font-medium whitespace-nowrap text-fg/90">
            {item.title}
          </span>
        )}
        {showHandles && (
          <>
            <Handle side="left" onPointerDown={(e) => p.begin(e, 'start')} />
            <Handle side="right" onPointerDown={(e) => p.begin(e, 'end')} />
          </>
        )}
        {lifted && width < NARROW_BAR && <DateBubble start={start} end={end} />}
      </div>
    )
  }

  // ---- markers ----
  const cx = x(start) + dw / 2
  const size = item.shape === 'deadline' ? 18 : item.shape === 'milestone' ? 24 : 14
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      title={label}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => p.begin(e, 'move')}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        'tl-item absolute flex items-center gap-2 rounded-full pr-2 outline-none select-none focus-visible:ring-2 focus-visible:ring-fg/70',
        'cursor-grab active:cursor-grabbing',
        lifted && 'z-30',
        item.done && 'opacity-50',
      )}
      style={{ ...style, top, left: cx - BAR_H / 2, height: BAR_H, touchAction: 'pan-x pan-y' }}
    >
      <span className="flex shrink-0 items-center justify-center" style={{ width: BAR_H, height: BAR_H }}>
        {item.shape === 'deadline' && (
          <span
            className={cn('block rotate-45 rounded-[4px] border-2 transition-transform', lifted && 'scale-125')}
            style={{
              width: size,
              height: size,
              borderColor: color,
              background: item.done ? 'transparent' : color,
              boxShadow: `0 0 16px -1px ${color}`,
            }}
          />
        )}
        {item.shape === 'milestone' && (
          <span
            className={cn('flex items-center justify-center rounded-full border-2 transition-transform', lifted && 'scale-125')}
            style={{ width: size, height: size, borderColor: color, boxShadow: `0 0 16px -2px ${color}`, background: 'var(--bg-elevated)' }}
          >
            <Flag size={12} style={{ color }} strokeWidth={2.4} />
          </span>
        )}
        {(item.shape === 'event' || item.shape === 'task') && (
          <span
            className={cn('block border-2 transition-transform', item.shape === 'task' ? 'rounded-[5px]' : 'rounded-full', lifted && 'scale-125')}
            style={{
              width: size,
              height: size,
              borderColor: color,
              background: item.done ? 'transparent' : `color-mix(in oklab, ${color} 55%, transparent)`,
              boxShadow: `0 0 12px -2px ${color}`,
            }}
          />
        )}
      </span>
      <span className="pointer-events-none max-w-[170px] truncate text-[12.5px] font-medium whitespace-nowrap text-fg/90">
        {item.shape === 'milestone' ? `Goal: ${item.title}` : item.title}
      </span>
      {lifted && <DateBubble start={start} end={end} />}
    </div>
  )
})

function Handle({ side, onPointerDown }: { side: 'left' | 'right'; onPointerDown: (e: React.PointerEvent) => void }) {
  return (
    <span
      aria-hidden
      onPointerDown={onPointerDown}
      className={cn(
        'absolute inset-y-0 z-10 flex w-4 cursor-ew-resize items-center justify-center',
        side === 'left' ? 'left-0' : 'right-0',
      )}
      style={{ touchAction: 'none' }}
    >
      <span className="h-3.5 w-[3px] rounded-full bg-fg/40 opacity-60 transition-opacity group-hover:opacity-100" />
    </span>
  )
}

/** Floating date label while dragging. */
function DateBubble({ start, end, align = 'centre' }: { start: DateStr; end: DateStr; align?: 'centre' | 'start' }) {
  return (
    <span
      className={cn(
        'glass-strong num pointer-events-none absolute -top-9 z-40 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap',
        align === 'centre' ? 'left-1/2 -translate-x-1/2' : 'left-0',
      )}
    >
      {fmt(start, 'EEE d MMM')}
      {end !== start && <> → {fmt(end, 'EEE d MMM')}</>}
    </span>
  )
}
