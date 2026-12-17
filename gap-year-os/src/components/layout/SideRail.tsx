import { motion } from 'framer-motion'
import { useId } from 'react'
import { Search, Settings } from 'lucide-react'
import { APP_NAME } from '../../config'
import { cn } from '../../lib/cn'
import { useUI } from '../../store/ui'
import { Pressable } from '../ui/Pressable'
import { NAV_ITEMS } from './nav'

/** Vertical navigation on iPad and desktop. */
export function SideRail({ onSearch }: { onSearch: () => void }) {
  const tab = useUI((s) => s.tab)
  const settingsOpen = useUI((s) => s.settingsOpen)
  const setTab = useUI((s) => s.setTab)
  const openSettings = useUI((s) => s.openSettings)

  return (
    <nav
      aria-label="Main"
      className="glass-strong fixed top-[calc(env(safe-area-inset-top)+12px)] bottom-3 left-3 z-30 hidden w-[84px] flex-col items-center rounded-[28px] py-4 md:flex lg:w-[212px] lg:items-stretch lg:px-3"
    >
      <div className="mb-6 flex items-center justify-center gap-2.5 lg:justify-start lg:px-2">
        <Logo />
        <span className="hidden text-[15px] font-semibold tracking-tight lg:inline">{APP_NAME}</span>
      </div>

      <ul className="flex flex-col gap-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id && !settingsOpen
          return (
            <li key={id}>
              <Pressable
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] font-medium transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm',
                  active ? 'text-fg' : 'text-faint hover:text-dim',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="rail-pill"
                    className="absolute inset-0 rounded-[20px] border border-line bg-surface-strong"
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

      <div className="mt-auto flex flex-col gap-1.5">
        <RailAction icon={Search} label="Search" onClick={onSearch} />
        <RailAction icon={Settings} label="Settings" onClick={openSettings} active={settingsOpen} />
      </div>
    </nav>
  )
}

function RailAction({
  icon: Icon,
  label,
  onClick,
  active,
}: {
  icon: typeof Search
  label: string
  onClick: () => void
  active?: boolean
}) {
  return (
    <Pressable
      onClick={onClick}
      aria-label={label}
      className={cn(
        'flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-[18px] text-[11px] font-medium transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-sm',
        active ? 'bg-surface-strong text-fg' : 'text-faint hover:text-dim',
      )}
    >
      <Icon size={20} strokeWidth={1.8} />
      <span>{label}</span>
    </Pressable>
  )
}

/** The app mark: a small orbit with a glowing core. */
export function Logo({ size = 36 }: { size?: number }) {
  // Each logo needs its own gradient id, or a hidden copy elsewhere on the page breaks it.
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id={`logo-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill="#0b1020" stroke={`url(#logo-${id})`} strokeOpacity=".5" />
      <ellipse cx="32" cy="32" rx="20" ry="9" fill="none" stroke={`url(#logo-${id})`} strokeWidth="2.5" transform="rotate(-28 32 32)" />
      <circle cx="32" cy="32" r="6.5" fill={`url(#logo-${id})`} />
      <circle cx="49" cy="22" r="3" fill="#a3e635" />
    </svg>
  )
}
