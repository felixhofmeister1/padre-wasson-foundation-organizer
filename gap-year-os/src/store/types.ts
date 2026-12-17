/**
 * The shape of everything the app saves.
 *
 * If you ever change these types, bump DATA_VERSION in migrations.ts and add a
 * step there that converts old saved data, so nothing you saved before breaks.
 */

/** A calendar day written as 'YYYY-MM-DD'. Plain text, so time zones can't shift it. */
export type DateStr = string

/** A clock time written as 'HH:mm' (24-hour). */
export type TimeStr = string

export type Category = {
  id: string
  name: string
  /** Hex colour, e.g. '#a78bfa'. */
  color: string
}

/**
 * How often something repeats.
 * - daily: every day
 * - weekdays: on chosen days (1 = Monday ... 7 = Sunday)
 * - perWeek: any days you like, a number of times per week (weeks start on Monday)
 */
export type Recurrence =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] }
  | { kind: 'perWeek'; times: number }

/**
 * - event: something that happens on a day (an interview, a trip), optionally over several days
 * - task: a one-off to-do on a day; shows in Today's checklist
 * - deadline: a due date; shown as a diamond on the timeline, can get a countdown card
 * - period: a stretch of time with a start and an end (an internship, a semester)
 * - recurring: a repeating commitment (work shifts, a weekly class)
 */
export type EventType = 'event' | 'task' | 'deadline' | 'period' | 'recurring'

export type Status = 'open' | 'done' | 'skipped'

export type PlanEvent = {
  id: string
  type: EventType
  title: string
  categoryId: string
  /** First day. For recurring items: the day the repetition starts. */
  start: DateStr
  /** Last day (periods, multi-day events, or when a repetition stops). */
  end?: DateStr
  time?: TimeStr
  endTime?: TimeStr
  /** Done / skipped. For recurring items see `occurrences` instead. */
  status: Status
  recurrence?: Recurrence
  /** Recurring items only: which days were done or skipped. */
  occurrences?: Record<DateStr, 'done' | 'skipped'>
  notes?: string
  link?: string
  /** Remind me this many minutes before (0 = at the time). */
  reminder?: number
  /** Show a countdown card on Today. */
  pinned?: boolean
  createdAt: number
  updatedAt: number
}

/** From `from` onwards the daily target is `amount` (e.g. 30 minutes from 1 January). */
export type TargetStep = { from: DateStr; amount: number }

export type HabitTarget = {
  /** e.g. 'min', 'pages', 'km'. */
  unit: string
  /** Sorted by date. The first step applies from the habit's start. */
  steps: TargetStep[]
}

/** What happened with a habit on one day. */
export type HabitLog = {
  /** Habits without a target: ticked off. */
  done?: boolean
  /** Habits with a target: how much was done (e.g. 20 minutes). */
  value?: number
  skipped?: boolean
}

export type Habit = {
  id: string
  title: string
  categoryId: string
  recurrence: Recurrence
  start: DateStr
  end?: DateStr
  target?: HabitTarget
  /** One entry per day you logged something. Streaks are worked out from this. */
  history: Record<DateStr, HabitLog>
  time?: TimeStr
  reminder?: number
  notes?: string
  link?: string
  createdAt: number
  updatedAt: number
}

export type Goal = {
  id: string
  title: string
  categoryId: string
  description?: string
  /** Optional date you want to reach it by; shown as a milestone on the timeline. */
  targetDate?: DateStr
  /** manual: you set the percentage. auto: worked out from the linked items. */
  progressMode: 'manual' | 'auto'
  /** 0–100, used when progressMode is 'manual'. */
  progress: number
  linkedEventIds: string[]
  linkedHabitIds: string[]
  status: 'active' | 'done'
  createdAt: number
  updatedAt: number
}

export type Settings = {
  theme: 'dark' | 'light'
  /** Used in the greeting on Today. Empty = no name. */
  name: string
}

/** Everything that is saved. */
export type AppData = {
  categories: Category[]
  events: PlanEvent[]
  habits: Habit[]
  goals: Goal[]
  settings: Settings
}

/** Points at any item, used to open the editor or search results. */
export type ItemRef = { kind: 'event' | 'habit' | 'goal'; id: string }
