import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** Page container: comfortable side padding, room for the tab bar, max width on big screens. */
export function Screen({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={cn(
        'mx-auto px-5 pt-[calc(env(safe-area-inset-top)+28px)] pb-[calc(env(safe-area-inset-bottom)+180px)] md:px-8 md:pt-[calc(env(safe-area-inset-top)+40px)] md:pb-28',
        wide ? 'max-w-none' : 'max-w-[1080px]',
      )}
    >
      {children}
    </div>
  )
}
