import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** Frosted-glass card with a thin light border. */
export function Card({
  children,
  className,
  style,
  glow,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Optional colour for a soft outer glow. */
  glow?: string
}) {
  return (
    <div
      className={cn('glass relative rounded-[24px]', className)}
      style={
        glow
          ? {
              ...style,
              boxShadow: `var(--glass-highlight), var(--shadow), 0 0 40px -16px ${glow}`,
            }
          : style
      }
    >
      {children}
    </div>
  )
}

/** Small uppercase section title with an optional element on the right. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-8 items-center justify-between gap-3 px-1">
      <h2 className="label">{children}</h2>
      {right}
    </div>
  )
}
