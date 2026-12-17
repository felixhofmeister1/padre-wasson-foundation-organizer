import { Search, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import { useUI } from '../../store/ui'
import { IconButton } from '../ui/Button'

/**
 * Title row at the top of each screen.
 * On phones it also shows the Search and Settings buttons (the side rail has them on iPad).
 */
export function ScreenHeader({
  title,
  eyebrow,
  right,
  onSearch,
}: {
  title: ReactNode
  eyebrow?: ReactNode
  right?: ReactNode
  onSearch: () => void
}) {
  const openSettings = useUI((s) => s.openSettings)
  return (
    <header className="pb-6">
      <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-0">
        <div className="num min-w-0 text-xs tracking-[0.18em] text-faint uppercase">{eyebrow}</div>
        <div className="-mr-2 flex shrink-0 items-center md:hidden">
          <IconButton icon={Search} label="Search" onClick={onSearch} />
          <IconButton icon={Settings} label="Settings" onClick={openSettings} />
        </div>
      </div>
      <div className="mt-1 flex items-end justify-between gap-4 md:mt-2">
        <h1 className="min-w-0 text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] md:text-[44px]">{title}</h1>
        {right && <div className="flex shrink-0 items-center gap-1 pb-1">{right}</div>}
      </div>
    </header>
  )
}
