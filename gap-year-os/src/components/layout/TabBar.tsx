import { motion } from 'framer-motion'
import { cn } from '../../lib/cn'
import { useUI } from '../../store/ui'
import { Pressable } from '../ui/Pressable'
import { NAV_ITEMS } from './nav'

/** Bottom tab bar on phones. */
export function TabBar() {
  const tab = useUI((s) => s.tab)
  const settingsOpen = useUI((s) => s.settingsOpen)
  const setTab = useUI((s) => s.setTab)

  return (
    <nav
      aria-label="Main"
      className="glass-strong fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-30 rounded-[26px] md:hidden"
    >
      <ul className="grid grid-cols-4 p-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id && !settingsOpen
          return (
            <li key={id}>
              <Pressable
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] font-medium transition-colors',
                  active ? 'text-fg' : 'text-faint',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-[20px] bg-surface-strong"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <Icon size={21} strokeWidth={active ? 2.1 : 1.8} className={cn('relative', active && 'text-accent')} />
                <span className="relative">{label}</span>
              </Pressable>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
