import type { HTMLMotionProps } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Pressable } from './Pressable'

type Variant = 'primary' | 'ghost' | 'soft' | 'danger'

type Props = HTMLMotionProps<'button'> & {
  variant?: Variant
  icon?: LucideIcon
  size?: 'md' | 'lg'
  children?: React.ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-fg shadow-[0_10px_30px_-10px_var(--accent)] hover:brightness-110 border border-white/10',
  soft: 'bg-surface-strong text-fg border border-line hover:border-line-strong',
  ghost: 'text-dim hover:text-fg hover:bg-surface',
  danger: 'bg-danger/12 text-danger border border-danger/30 hover:bg-danger/20',
}

/** Standard button. Always at least 44px tall for comfortable tapping. */
export function Button({ variant = 'soft', icon: Icon, size = 'md', className, children, ...rest }: Props) {
  return (
    <Pressable
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-medium transition-[background,color,border-color,filter] disabled:pointer-events-none disabled:opacity-40',
        size === 'lg' ? 'min-h-14 px-6 text-base' : 'min-h-11 px-4 text-sm',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon size={size === 'lg' ? 20 : 18} strokeWidth={2} />}
      {children}
    </Pressable>
  )
}

/** Round icon-only button (44px). Always give it a label for screen readers. */
export function IconButton({
  icon: Icon,
  label,
  className,
  size = 20,
  ...rest
}: HTMLMotionProps<'button'> & { icon: LucideIcon; label: string; size?: number }) {
  return (
    <Pressable
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-dim transition-colors hover:bg-surface-strong hover:text-fg',
        className,
      )}
      {...rest}
    >
      <Icon size={size} strokeWidth={1.9} />
    </Pressable>
  )
}
