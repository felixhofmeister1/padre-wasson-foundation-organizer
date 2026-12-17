import {
  CalendarClock,
  CalendarRange,
  CircleCheck,
  Diamond,
  Flame,
  Repeat,
  Target,
  type LucideIcon,
} from 'lucide-react'
import type { EventType } from '../../store/types'
import type { Kind } from '../../store/ui'

export const KIND_META: Record<Kind, { label: string; icon: LucideIcon; placeholder: string; hint: string }> = {
  task: { label: 'Task', icon: CircleCheck, placeholder: 'What needs doing?', hint: 'A to-do on a day' },
  event: { label: 'Event', icon: CalendarClock, placeholder: 'What’s happening?', hint: 'Something on a date' },
  deadline: { label: 'Deadline', icon: Diamond, placeholder: 'What’s due?', hint: 'A due date' },
  period: { label: 'Period', icon: CalendarRange, placeholder: 'e.g. Internship at …', hint: 'From one date to another' },
  habit: { label: 'Habit', icon: Flame, placeholder: 'e.g. Spanish practice', hint: 'Something you do regularly' },
  goal: { label: 'Goal', icon: Target, placeholder: 'What do you want to achieve?', hint: 'A long-term goal' },
}

/** Icon for a saved event of each type. */
export const EVENT_ICON: Record<EventType, LucideIcon> = {
  task: CircleCheck,
  event: CalendarClock,
  deadline: Diamond,
  period: CalendarRange,
  recurring: Repeat,
}
