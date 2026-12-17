import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/cn'
import { useIsWide } from '../../lib/useMediaQuery'
import { IconButton } from './Button'

/**
 * A panel that slides up from the bottom on phones (drag it down to close)
 * and appears as a centred dialog on iPad and desktop.
 */
export function Sheet({
  open,
  onClose,
  title,
  headerRight,
  children,
  footer,
  size = 'md',
  label,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  headerRight?: ReactNode
  children: ReactNode
  /** Sticks to the bottom of the sheet (e.g. the Save button). */
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** Accessible name when there is no visible title. */
  label?: string
}) {
  const wide = useIsWide()
  const drag = useDragControls()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose()
  }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6" role="presentation">
          <motion.div
            className="absolute inset-0 bg-[#02030a]/60 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : label}
            className={cn(
              'glass-strong relative flex max-h-[92dvh] w-full flex-col overflow-hidden',
              'rounded-t-[30px] md:rounded-[30px]',
              size === 'sm' && 'md:max-w-md',
              size === 'md' && 'md:max-w-xl',
              size === 'lg' && 'md:max-w-2xl',
            )}
            style={{ background: 'color-mix(in oklab, var(--bg-elevated) 92%, transparent)' }}
            initial={wide ? { opacity: 0, scale: 0.94, y: 16 } : { y: '100%' }}
            animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.96, y: 10 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36, mass: 0.9 }}
            drag={wide ? false : 'y'}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.7 }}
            onDragEnd={onDragEnd}
          >
            {/* Header: on phones this is also the drag handle. */}
            <div
              className="shrink-0 touch-none px-5 pt-2.5 md:px-6 md:pt-5"
              onPointerDown={(e) => !wide && drag.start(e)}
            >
              <div className="mx-auto mb-2 h-1.5 w-11 rounded-full bg-line-strong md:hidden" />
              {(title || headerRight) && (
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
                  <div className="flex items-center gap-1">
                    {headerRight}
                    <IconButton icon={X} label="Close" onClick={onClose} className="-mr-2" />
                  </div>
                </div>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-5 md:px-6">{children}</div>
            {footer && (
              <div className="shrink-0 border-t border-line px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+14px)] md:px-6 md:pb-5">
                {footer}
              </div>
            )}
            {!footer && <div className="pb-[env(safe-area-inset-bottom)]" />}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
