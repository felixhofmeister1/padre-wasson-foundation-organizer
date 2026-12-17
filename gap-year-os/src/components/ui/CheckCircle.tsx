import { AnimatePresence, motion } from 'framer-motion'
import { Check, SkipForward } from 'lucide-react'
import { buzz } from '../../lib/haptics'
import { ProgressRing } from './ProgressRing'
import { Pressable } from './Pressable'

/**
 * The round checkbox used in lists. Filling it plays a small burst.
 * Pass `progress` (0..1) for habits with a target: it then shows a progress ring.
 */
export function CheckCircle({
  checked,
  skipped,
  color,
  onToggle,
  label,
  progress,
}: {
  checked: boolean
  skipped?: boolean
  color: string
  onToggle: () => void
  label: string
  progress?: number
}) {
  return (
    <Pressable
      onClick={() => {
        if (!checked) buzz([10, 30, 14])
        onToggle()
      }}
      pressScale={0.82}
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      {skipped ? (
        <span className="flex size-[26px] items-center justify-center rounded-full border-2 border-dashed border-line-strong text-faint">
          <SkipForward size={12} />
        </span>
      ) : progress !== undefined ? (
        <ProgressRing value={checked ? 1 : progress} size={30} stroke={3.2} color={color}>
          <AnimatePresence initial={false}>
            {checked && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: 'spring', stiffness: 600, damping: 20 }}
                className="flex size-[22px] items-center justify-center rounded-full"
                style={{ background: color }}
              >
                <Check size={14} strokeWidth={3.2} className="text-[#0a0a18]" />
              </motion.span>
            )}
          </AnimatePresence>
        </ProgressRing>
      ) : (
        <motion.span
          className="flex size-[26px] items-center justify-center rounded-full border-2"
          initial={false}
          animate={{
            backgroundColor: checked ? color : 'rgba(0,0,0,0)',
            borderColor: checked ? color : 'var(--line-strong)',
            scale: checked ? [1, 1.18, 1] : 1,
          }}
          transition={{ duration: 0.35 }}
          style={{ boxShadow: checked ? `0 0 14px -2px ${color}` : undefined }}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="#0a0a18"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
              transition={{ duration: 0.3, delay: checked ? 0.08 : 0 }}
            />
          </svg>
        </motion.span>
      )}
      {/* Burst ring when ticked. */}
      <AnimatePresence initial={false}>
        {checked && (
          <motion.span
            key="burst"
            className="pointer-events-none absolute inset-1 rounded-full border-2"
            style={{ borderColor: color }}
            initial={{ scale: 0.6, opacity: 0.9 }}
            animate={{ scale: 1.7, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
    </Pressable>
  )
}
