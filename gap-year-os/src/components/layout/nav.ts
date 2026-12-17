import { CalendarDays, ChartGantt, Sun, Target, type LucideIcon } from 'lucide-react'
import type { Tab } from '../../store/ui'

export const NAV_ITEMS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', icon: Sun },
  { id: 'timeline', label: 'Timeline', icon: ChartGantt },
  { id: 'week', label: 'Week', icon: CalendarDays },
  { id: 'goals', label: 'Goals', icon: Target },
]
