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
    <header className="flex items-end justify-between gap-4 pb-6">
      <div className="min-w-0">
        {eyebrow && <div className="num mb-2 text-xs tracking-[0.18em] text-faint uppercase">{eyebrow}</div>}
        <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] md:text-[42px]">{title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {right}
        <div className="flex items-center md:hidden">
          <IconButton icon={Search} label="Search" onClick={onSearch} />
          <IconButton icon={Settings} label="Settings" onClick={openSettings} />
        </div>
      </div>
    </header>
  )
}
