import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { Button } from './Button'

/**
 * Ask a yes/no question anywhere:  if (await confirm({ title: 'Delete?' })) { ... }
 */
type Request = {
  title: string
  text?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  resolve: (ok: boolean) => void
}

const useConfirmStore = create<{ req: Request | null }>(() => ({ req: null }))

export function confirm(opts: Omit<Request, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => useConfirmStore.setState({ req: { ...opts, resolve } }))
}

export function ConfirmHost() {
  const req = useConfirmStore((s) => s.req)
  const answer = (ok: boolean) => {
    req?.resolve(ok)
    useConfirmStore.setState({ req: null })
  }
  return createPortal(
    <AnimatePresence>
      {req && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6">
          <motion.div
            className="absolute inset-0 bg-[#02030a]/70 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => answer(false)}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={req.title}
            className="glass-strong relative w-full max-w-sm rounded-[28px] p-6"
            style={{ background: 'color-mix(in oklab, var(--bg-elevated) 94%, transparent)' }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          >
            <h2 className="text-lg font-semibold tracking-tight">{req.title}</h2>
            {req.text && <p className="mt-2 text-sm leading-relaxed text-dim">{req.text}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="soft" onClick={() => answer(false)}>
                {req.cancelLabel ?? 'Cancel'}
              </Button>
              <Button variant={req.danger ? 'danger' : 'primary'} onClick={() => answer(true)} autoFocus>
                {req.confirmLabel ?? 'OK'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
