import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { Pressable } from './Pressable'

/**
 * Short messages at the top of the screen, optionally with an action:
 *   toast('Deleted', { label: 'Undo', onClick: restore })
 * A duration of 0 keeps the message until its button is tapped.
 */
type Toast = { id: number; message: string; action?: { label: string; onClick: () => void } }

const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }))
let nextId = 1

export function toast(message: string, action?: Toast['action'], duration = 5000): void {
  const id = nextId++
  // Only one message at a time keeps it calm.
  useToasts.setState({ toasts: [{ id, message, action }] })
  if (duration > 0) setTimeout(() => dismiss(id), duration)
}

function dismiss(id: number) {
  useToasts.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
}

export function ToastHost() {
  const toasts = useToasts((s) => s.toasts)
  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] md:pl-[100px] lg:pl-[228px] z-[80] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97, pointerEvents: 'none', transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass-strong pointer-events-auto flex min-h-13 w-full max-w-md items-center gap-3 rounded-[20px] py-2 pr-2 pl-5 text-sm"
          >
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <Pressable
                onClick={() => {
                  t.action?.onClick()
                  dismiss(t.id)
                }}
                className="min-h-10 rounded-[14px] bg-accent/15 px-4 font-semibold text-accent"
              >
                {t.action.label}
              </Pressable>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
