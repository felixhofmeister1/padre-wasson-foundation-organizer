import { useCallback, useEffect, useRef, useState } from 'react'
import { addDays } from '../../lib/dates'
import { buzz } from '../../lib/haptics'
import type { DateStr } from '../../store/types'
import type { TLItem } from './layout'

export type DragMode = 'move' | 'start' | 'end'
export type Preview = { key: string; start: DateStr; end: DateStr }

type Session = {
  pointerId: number
  item: TLItem
  mode: DragMode
  x0: number
  y0: number
  scroll0: number
  /** pending: waiting for a long-press (touch). armed: waiting for movement (mouse/handles). */
  phase: 'pending' | 'armed' | 'dragging'
  timer?: number
  lastX: number
  delta: number
  /** Furthest the pointer got from where it started. */
  maxMoved: number
}

const LONG_PRESS_MS = 260
const EDGE = 56 // px from the side where dragging scrolls the timeline

/**
 * Drag-to-edit for timeline items.
 * - Mouse: drag right away.  Touch: press and hold, then drag (so a normal swipe still scrolls).
 * - Edge handles resize immediately.  A quick tap opens the item instead.
 */
export function useTimelineDrag({
  scroller,
  dayWidth,
  onCommit,
  onTap,
}: {
  scroller: React.RefObject<HTMLDivElement | null>
  dayWidth: number
  onCommit: (item: TLItem, start: DateStr, end: DateStr) => void
  onTap: (item: TLItem) => void
}) {
  const [preview, setPreview] = useState<Preview | null>(null)
  const session = useRef<Session | null>(null)
  const raf = useRef<number | null>(null)
  const dw = useRef(dayWidth)
  dw.current = dayWidth
  const handlers = useRef({ onCommit, onTap })
  handlers.current = { onCommit, onTap }

  const datesFor = (s: Session, delta: number): { start: DateStr; end: DateStr } => {
    const { start, end } = s.item
    if (s.mode === 'move') return { start: addDays(start, delta), end: addDays(end, delta) }
    if (s.mode === 'start') {
      const ns = addDays(start, delta)
      return { start: ns > end ? end : ns, end }
    }
    const ne = addDays(end, delta)
    return { start, end: ne < start ? start : ne }
  }

  const update = useCallback(() => {
    const s = session.current
    const el = scroller.current
    if (!s || !el || s.phase !== 'dragging') return
    const dx = s.lastX - s.x0 + (el.scrollLeft - s.scroll0)
    const delta = Math.round(dx / dw.current)
    if (delta !== s.delta) {
      s.delta = delta
      const d = datesFor(s, delta)
      setPreview({ key: s.item.key, ...d })
    }
  }, [scroller])

  // Scroll the timeline while dragging near its left/right edge.
  const autoScroll = useCallback(() => {
    const s = session.current
    const el = scroller.current
    if (!s || !el || s.phase !== 'dragging') {
      raf.current = null
      return
    }
    const r = el.getBoundingClientRect()
    let speed = 0
    if (s.lastX < r.left + EDGE) speed = -Math.ceil(((r.left + EDGE - s.lastX) / EDGE) * 14)
    else if (s.lastX > r.right - EDGE) speed = Math.ceil(((s.lastX - (r.right - EDGE)) / EDGE) * 14)
    if (speed) {
      el.scrollLeft += speed
      update()
    }
    raf.current = requestAnimationFrame(autoScroll)
  }, [scroller, update])

  const startDragging = useCallback(() => {
    const s = session.current
    if (!s) return
    s.phase = 'dragging'
    s.delta = 0
    setPreview({ key: s.item.key, start: s.item.start, end: s.item.end })
    buzz(12)
    if (raf.current === null) raf.current = requestAnimationFrame(autoScroll)
  }, [autoScroll])

  const end = useCallback((commit: boolean) => {
    const s = session.current
    if (!s) return
    clearTimeout(s.timer)
    session.current = null
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
    if (commit && s.phase === 'dragging' && s.delta !== 0) {
      const d = datesFor(s, s.delta)
      handlers.current.onCommit(s.item, d.start, d.end)
    }
    setPreview(null)
  }, [])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const s = session.current
      if (!s || e.pointerId !== s.pointerId) return
      s.lastX = e.clientX
      const moved = Math.hypot(e.clientX - s.x0, e.clientY - s.y0)
      s.maxMoved = Math.max(s.maxMoved, moved)
      if (s.phase === 'pending' && moved > 8) {
        // Finger moved before the long-press: it's a scroll, not a drag.
        end(false)
        return
      }
      if (s.phase === 'armed' && moved > 4) startDragging()
      if (s.phase === 'dragging') update()
    }
    const up = (e: PointerEvent) => {
      const s = session.current
      if (!s || e.pointerId !== s.pointerId) return
      // A slow tap (held a moment but never moved) still opens the item.
      if (s.phase !== 'dragging' || (s.delta === 0 && s.maxMoved < 8)) {
        end(false)
        handlers.current.onTap(s.item)
        return
      }
      end(true)
    }
    const cancel = (e: PointerEvent) => {
      if (session.current && e.pointerId === session.current.pointerId) end(false)
    }
    // While dragging on a touch screen, stop the page/timeline from scrolling.
    const touchMove = (e: TouchEvent) => {
      if (session.current?.phase === 'dragging') e.preventDefault()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('touchmove', touchMove, { passive: false })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('touchmove', touchMove)
    }
  }, [end, startDragging, update])

  /** Attach to an item's onPointerDown. */
  const begin = useCallback(
    (e: React.PointerEvent, item: TLItem, mode: DragMode) => {
      e.stopPropagation()
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const el = scroller.current
      if (!el || session.current) return
      const canDrag = mode === 'move' ? item.draggable : item.resizable
      const touch = e.pointerType !== 'mouse'
      const s: Session = {
        pointerId: e.pointerId,
        item,
        mode,
        x0: e.clientX,
        y0: e.clientY,
        lastX: e.clientX,
        scroll0: el.scrollLeft,
        phase: touch && mode === 'move' ? 'pending' : 'armed',
        delta: 0,
        maxMoved: 0,
      }
      session.current = s
      if (!canDrag) {
        // Not draggable: only a tap does something.
        s.phase = 'pending'
        return
      }
      if (s.phase === 'pending') s.timer = window.setTimeout(startDragging, LONG_PRESS_MS)
    },
    [scroller, startDragging],
  )

  return { preview, begin, dragging: preview?.key ?? null }
}
