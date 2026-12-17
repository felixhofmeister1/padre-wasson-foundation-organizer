import { Plus } from 'lucide-react'
import { Pressable } from '../ui/Pressable'

/** The floating + button, on every screen. */
export function Fab({ onClick }: { onClick: () => void }) {
  return (
    <Pressable
      onClick={onClick}
      pressScale={0.9}
      aria-label="Add something"
      className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+96px)] z-40 flex size-16 items-center justify-center rounded-[22px] border border-white/15 bg-accent text-accent-fg shadow-[0_14px_40px_-8px_var(--accent),inset_0_1px_0_rgba(255,255,255,0.35)] md:right-7 md:bottom-[calc(env(safe-area-inset-bottom)+28px)]"
    >
      <Plus size={28} strokeWidth={2.4} />
    </Pressable>
  )
}
