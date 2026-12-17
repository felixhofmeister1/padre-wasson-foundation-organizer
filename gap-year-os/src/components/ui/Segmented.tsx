import { motion } from 'framer-motion'
import { useId } from 'react'
import { cn } from '../../lib/cn'
import { Pressable } from './Pressable'

/** A row of options where exactly one is selected (like iOS segmented control). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
  size = 'md',
}: {
  value: T
  options: { value: T; label: string; icon?: React.ComponentType<{ size?: number }> }[]
  onChange: (v: T) => void
  className?: string
  size?: 'sm' | 'md'
}) {
  const id = useId()
  return (
    <div
      role="radiogroup"
      className={cn('flex rounded-[18px] border border-line bg-surface p-1', className)}
    >
      {options.map((o) => {
        const active = o.value === value
        const Icon = o.icon
        return (
          <Pressable
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 rounded-[14px] px-3 font-medium whitespace-nowrap transition-colors',
              size === 'sm' ? 'min-h-9 text-xs' : 'min-h-11 text-sm',
              active ? 'text-fg' : 'text-faint hover:text-dim',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[14px] border border-line-strong bg-surface-strong shadow-sm"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            {Icon && (
              <span className="relative">
                <Icon size={16} />
              </span>
            )}
            <span className="relative">{o.label}</span>
          </Pressable>
        )
      })}
    </div>
  )
}
