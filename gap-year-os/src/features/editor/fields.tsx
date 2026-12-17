import { motion } from 'framer-motion'
import { CalendarDays, Clock, Minus, Plus, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { KIND_META } from '../../components/items/meta'
import { IconButton } from '../../components/ui/Button'
import { Pressable } from '../../components/ui/Pressable'
import { Segmented } from '../../components/ui/Segmented'
import { cn } from '../../lib/cn'
import { addDays, friendlyDate, startOfWeek, today, WEEKDAY_LETTER, WEEKDAY_SHORT } from '../../lib/dates'
import { useData } from '../../store/data'
import type { DateStr, Recurrence, TargetStep } from '../../store/types'
import type { Kind } from '../../store/ui'

/** Small label above a field. */
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="label px-1">{label}</div>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------

export function TypePicker({ value, onChange, kinds }: { value: Kind; onChange: (k: Kind) => void; kinds: Kind[] }) {
  return (
    <div className={cn('grid gap-2', kinds.length > 4 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-4')} role="radiogroup" aria-label="What are you adding?">
      {kinds.map((k) => {
        const { label, icon: Icon } = KIND_META[k]
        const active = k === value
        return (
          <Pressable
            key={k}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(k)}
            className={cn(
              'relative flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-[18px] border text-xs font-medium transition-colors',
              active ? 'border-accent/50 text-fg' : 'border-line bg-surface text-dim hover:text-fg',
            )}
          >
            {active && (
              <motion.span
                layoutId="kind-pill"
                className="absolute inset-0 rounded-[17px] bg-accent/15 shadow-[0_0_24px_-8px_var(--accent)]"
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              />
            )}
            <Icon size={19} className={cn('relative', active && 'text-accent')} />
            <span className="relative">{label}</span>
          </Pressable>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------

export function CategoryPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const categories = useData((s) => s.categories)
  return (
    <div className="-mx-5 overflow-x-auto px-5 no-scrollbar md:-mx-6 md:px-6" role="radiogroup" aria-label="Category">
      <div className="flex w-max gap-2 py-0.5">
        {categories.map((c) => {
          const active = c.id === value
          return (
            <Pressable
              key={c.id}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(c.id)}
              style={{ '--c': c.color } as React.CSSProperties}
              className={cn(
                'flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
                active ? 'cat-soft text-fg' : 'border-line bg-surface text-dim hover:text-fg',
              )}
            >
              <span className="cat-dot size-2.5 rounded-full" />
              {c.name}
            </Pressable>
          )
        })}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

/** A date field that looks like the rest of the app but opens the device's own date picker. */
export function DateInput({
  value,
  onChange,
  placeholder = 'Pick a date',
  onClear,
  min,
  label,
}: {
  value?: DateStr
  onChange: (d: DateStr) => void
  placeholder?: string
  onClear?: () => void
  min?: DateStr
  label: string
}) {
  return (
    <div className="relative flex items-center">
      <label className="field relative flex cursor-pointer items-center gap-3 pr-3">
        <CalendarDays size={18} className="shrink-0 text-faint" />
        <span className={cn('num flex-1 truncate text-[15px]', !value && 'text-faint')}>
          {value ? friendlyDate(value) : placeholder}
        </span>
        <input
          type="date"
          aria-label={label}
          value={value ?? ''}
          min={min}
          onChange={(e) => (e.target.value ? onChange(e.target.value) : onClear?.())}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker?.()
            } catch {
              /* older browsers just focus the field */
            }
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      {value && onClear && (
        <IconButton icon={X} label={`Clear ${label.toLowerCase()}`} size={16} onClick={onClear} className="absolute right-1" />
      )}
    </div>
  )
}

export function TimeInput({
  value,
  onChange,
  label,
  placeholder = 'Add time',
}: {
  value?: string
  onChange: (t: string | undefined) => void
  label: string
  placeholder?: string
}) {
  return (
    <div className="relative flex items-center">
      <label className="field relative flex cursor-pointer items-center gap-3 pr-3">
        <Clock size={18} className="shrink-0 text-faint" />
        <span className={cn('num flex-1 text-[15px]', !value && 'text-faint')}>{value ?? placeholder}</span>
        <input
          type="time"
          aria-label={label}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value || undefined)}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker?.()
            } catch {
              /* ignore */
            }
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      {value && <IconButton icon={X} label={`Clear ${label.toLowerCase()}`} size={16} onClick={() => onChange(undefined)} className="absolute right-1" />}
    </div>
  )
}

/** One-tap date shortcuts. */
export function DateChips({ value, onChange }: { value?: DateStr; onChange: (d: DateStr) => void }) {
  const t = today()
  const nextMonday = addDays(startOfWeek(t), 7)
  const chips: [string, DateStr][] = [
    ['Today', t],
    ['Tomorrow', addDays(t, 1)],
    ['Next week', nextMonday],
    ['In a month', addDays(t, 30)],
  ]
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map(([label, d]) => (
        <Chip key={label} active={value === d} onClick={() => onChange(d)}>
          {label}
        </Chip>
      ))}
    </div>
  )
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Pressable
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors',
        active ? 'border-accent/50 bg-accent/15 text-fg' : 'border-line bg-surface text-dim hover:text-fg',
      )}
    >
      {children}
    </Pressable>
  )
}

// ---------------------------------------------------------------------------

export function RecurrenceEditor({ value, onChange }: { value: Recurrence; onChange: (r: Recurrence) => void }) {
  return (
    <div className="space-y-3">
      <Segmented
        value={value.kind}
        onChange={(kind) =>
          onChange(
            kind === 'daily'
              ? { kind }
              : kind === 'weekdays'
                ? { kind, days: value.kind === 'weekdays' ? value.days : [1, 2, 3, 4, 5] }
                : { kind, times: value.kind === 'perWeek' ? value.times : 3 },
          )
        }
        options={[
          { value: 'daily', label: 'Every day' },
          { value: 'weekdays', label: 'Some days' },
          { value: 'perWeek', label: 'X per week' },
        ]}
      />
      {value.kind === 'weekdays' && (
        <div className="flex justify-between gap-1.5" role="group" aria-label="Days of the week">
          {WEEKDAY_LETTER.map((letter, i) => {
            const day = i + 1
            const on = value.days.includes(day)
            return (
              <Pressable
                key={day}
                aria-label={WEEKDAY_SHORT[i]}
                aria-pressed={on}
                onClick={() => {
                  const days = on ? value.days.filter((d) => d !== day) : [...value.days, day].sort()
                  if (days.length) onChange({ kind: 'weekdays', days })
                }}
                className={cn(
                  'flex aspect-square max-w-12 flex-1 items-center justify-center rounded-full border text-sm font-semibold transition-colors',
                  on ? 'border-accent/60 bg-accent text-accent-fg' : 'border-line bg-surface text-dim',
                )}
              >
                {letter}
              </Pressable>
            )
          })}
        </div>
      )}
      {value.kind === 'perWeek' && (
        <div className="flex items-center justify-between rounded-[18px] border border-line bg-surface px-4 py-1.5">
          <span className="text-sm text-dim">Times per week (any days)</span>
          <Stepper value={value.times} min={1} max={7} onChange={(times) => onChange({ kind: 'perWeek', times })} />
        </div>
      )}
    </div>
  )
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  suffix,
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number
  suffix?: string
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  return (
    <div className="flex items-center gap-1">
      <IconButton icon={Minus} label="Less" size={18} onClick={() => onChange(clamp(value - step))} disabled={value <= min} className="disabled:opacity-30" />
      <span className="num min-w-12 text-center text-lg font-semibold">
        {value}
        {suffix && <span className="ml-1 text-sm font-normal text-dim">{suffix}</span>}
      </span>
      <IconButton icon={Plus} label="More" size={18} onClick={() => onChange(clamp(value + step))} disabled={value >= max} className="disabled:opacity-30" />
    </div>
  )
}

// ---------------------------------------------------------------------------

const UNITS = ['min', 'pages', 'km', 'reps']

/** Daily target for a habit, with optional changes from a date. */
export function TargetEditor({
  enabled,
  onEnabled,
  amount,
  onAmount,
  unit,
  onUnit,
  changes,
  onChanges,
  start,
}: {
  enabled: boolean
  onEnabled: (b: boolean) => void
  amount: number
  onAmount: (n: number) => void
  unit: string
  onUnit: (u: string) => void
  changes: TargetStep[]
  onChanges: (c: TargetStep[]) => void
  start: DateStr
}) {
  const stepSize = unit === 'min' ? 5 : 1
  const addChange = () => {
    const last = changes[changes.length - 1]
    // Default: the 1st of next month, doubling the latest amount.
    const d = new Date()
    const firstOfNext = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    const pad = (n: number) => String(n).padStart(2, '0')
    let from = `${firstOfNext.getFullYear()}-${pad(firstOfNext.getMonth() + 1)}-01`
    if (from <= start) from = addDays(start, 30)
    if (last && from <= last.from) from = addDays(last.from, 30)
    onChanges([...changes, { from, amount: (last?.amount ?? amount) * 2 }])
  }

  return (
    <div className="space-y-3">
      <Toggle checked={enabled} onChange={onEnabled} label="Daily target" hint="e.g. 15 minutes or 10 pages, shown as a progress ring" />
      {enabled && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-4 py-2">
            <Stepper value={amount} min={1} step={stepSize} onChange={onAmount} />
            <div className="flex flex-wrap gap-1.5">
              {UNITS.map((u) => (
                <Pressable
                  key={u}
                  onClick={() => onUnit(u)}
                  aria-pressed={unit === u}
                  className={cn(
                    'min-h-9 rounded-full px-3 text-xs font-medium',
                    unit === u ? 'bg-accent/20 text-fg' : 'text-dim hover:text-fg',
                  )}
                >
                  {u}
                </Pressable>
              ))}
              {!UNITS.includes(unit) && <span className="min-h-9 rounded-full bg-accent/20 px-3 py-2 text-xs">{unit}</span>}
            </div>
          </div>
          {changes.map((c, i) => (
            <div key={i} className="space-y-1 rounded-[18px] border border-line bg-surface p-1.5 pl-4">
              <div className="flex items-center gap-2">
                <span className="w-12 shrink-0 text-sm text-dim">From</span>
                <div className="min-w-0 flex-1">
                  <DateInput
                    label="Change from"
                    value={c.from}
                    min={addDays(start, 1)}
                    onChange={(from) => onChanges(changes.map((x, j) => (j === i ? { ...x, from } : x)))}
                  />
                </div>
                <IconButton icon={X} label="Remove change" size={16} onClick={() => onChanges(changes.filter((_, j) => j !== i))} />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-12 shrink-0 text-sm text-dim">Target</span>
                <Stepper
                  value={c.amount}
                  min={1}
                  step={stepSize}
                  suffix={unit}
                  onChange={(n) => onChanges(changes.map((x, j) => (j === i ? { ...x, amount: n } : x)))}
                />
              </div>
            </div>
          ))}
          <Pressable onClick={addChange} className="flex min-h-11 items-center gap-2 px-1 text-sm font-medium text-accent">
            <Plus size={16} /> Change the target from a date
          </Pressable>
        </motion.div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean
  onChange: (b: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <Pressable
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      pressScale={0.98}
      className="flex min-h-14 w-full items-center gap-4 rounded-[18px] border border-line bg-surface px-4 py-2 text-left"
    >
      <span className="flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
        {hint && <span className="block text-xs text-faint">{hint}</span>}
      </span>
      <span
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full border transition-colors',
          checked ? 'border-accent/60 bg-accent' : 'border-line-strong bg-surface-strong',
        )}
      >
        <motion.span
          className="absolute top-0.5 size-[22px] rounded-full bg-white shadow"
          animate={{ left: checked ? 22 : 2 }}
          transition={{ type: 'spring', stiffness: 600, damping: 34 }}
        />
      </span>
    </Pressable>
  )
}

// ---------------------------------------------------------------------------

export const REMINDER_OPTIONS: [string, number | undefined][] = [
  ['No reminder', undefined],
  ['At the time', 0],
  ['10 minutes before', 10],
  ['30 minutes before', 30],
  ['1 hour before', 60],
  ['1 day before', 1440],
]

export function ReminderSelect({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <select
      className="field"
      aria-label="Reminder"
      value={value === undefined ? '' : String(value)}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
    >
      {REMINDER_OPTIONS.map(([label, v]) => (
        <option key={label} value={v === undefined ? '' : String(v)}>
          {label}
        </option>
      ))}
    </select>
  )
}
