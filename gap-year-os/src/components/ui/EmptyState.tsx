import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { Plus } from 'lucide-react'
import { Button } from './Button'

/** Friendly message for an empty screen or section, with one clear action. */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  onAction,
  compact,
}: {
  icon: LucideIcon
  title: string
  text?: string
  action?: string
  onAction?: () => void
  compact?: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      className={
        compact
          ? 'flex flex-col items-center gap-3 px-6 py-8 text-center'
          : 'flex flex-col items-center gap-4 px-6 py-14 text-center'
      }
    >
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-accent/30 blur-2xl" />
        <div className="glass relative flex size-16 items-center justify-center rounded-[22px] text-accent">
          <Icon size={28} strokeWidth={1.6} />
        </div>
      </div>
      <div className="max-w-xs space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-balance">{title}</h3>
        {text && <p className="text-sm leading-relaxed text-dim">{text}</p>}
      </div>
      {action && onAction && (
        <Button variant="primary" icon={Plus} onClick={onAction} className="mt-1">
          {action}
        </Button>
      )}
    </motion.div>
  )
}
