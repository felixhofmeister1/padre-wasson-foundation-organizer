import { motion } from 'framer-motion'
import { Flag, Flame, Minus, Plus, SkipForward, Sparkles, Trophy } from 'lucide-react'
import { EVENT_ICON } from '../../components/items/meta'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { CheckCircle } from '../../components/ui/CheckCircle'
import { ProgressRing } from '../../components/ui/ProgressRing'
import { Pressable } from '../../components/ui/Pressable'
import { cn } from '../../lib/cn'
import { daysBetween, fmt, friendlyDate } from '../../lib/dates'
import { useCategoryLookup } from '../../lib/useCategories'
import type { DateStr } from '../../store/types'
import { useUI } from '../../store/ui'
import { nudgeGoal, setGoalAchieved, toggleEventDone } from '../actions'
import type { GoalView, LinkedRow } from './useGoalsData'

const MAX_ROWS = 4

/** "in 58 days", "tomorrow", "3 days ago" with a colour hint when it's close. */
function targetText(date: DateStr, ref: DateStr): { text: string; tone: 'calm' | 'soon' | 'late' } {
  const d = daysBetween(ref, date)
  if (d < 0) return { text: `${-d} ${d === -1 ? 'day' : 'days'} ago`, tone: 'late' }
  if (d === 0) return { text: 'today', tone: 'soon' }
  if (d === 1) return { text: 'tomorrow', tone: 'soon' }
  return { text: `in ${d} days`, tone: d <= 14 ? 'soon' : 'calm' }
}

export function GoalCard({ view, today }: { view: GoalView; today: DateStr }) {
  const { goal, progress, linked } = view
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const c = cat(goal.categoryId)
  const target = goal.targetDate ? targetText(goal.targetDate, today) : null
  const manual = goal.progressMode === 'manual'
  const ready = progress >= 100

  return (
    <motion.div layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}>
      <Card className="flex h-full flex-col overflow-hidden p-2" glow={ready ? c.color : undefined} style={{ '--c': c.color } as React.CSSProperties}>
        {/* Soft colour wash in the corner */}
        <div
          className="pointer-events-none absolute -top-16 -right-16 size-44 rounded-full opacity-25 blur-3xl"
          style={{ background: c.color }}
        />
        <Pressable
          pressScale={0.985}
          onClick={() => openEdit({ kind: 'goal', id: goal.id })}
          className="relative block w-full rounded-[18px] px-3 pt-3 pb-2 text-left"
        >
          <div className="flex items-start gap-3">
            <h3 className="min-w-0 flex-1 text-[17px] leading-snug font-semibold tracking-tight text-balance">{goal.title}</h3>
            <span className="num cat-text shrink-0 text-[22px] leading-none font-semibold">
              {progress}
              <span className="text-sm text-dim">%</span>
            </span>
          </div>
          {goal.description && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-dim">{goal.description}</p>}
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
            <motion.div
              className="h-full rounded-full"
              style={{
                background: `linear-gradient(90deg, color-mix(in oklab, ${c.color} 55%, transparent), ${c.color})`,
                boxShadow: `0 0 12px ${c.color}`,
              }}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 20 }}
            />
          </div>
        </Pressable>

        <div className="relative flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 px-3 text-xs text-faint">
          {target && (
            <span
              className={cn(
                'num flex items-center gap-1.5',
                target.tone === 'soon' && 'text-warn',
                target.tone === 'late' && 'text-danger',
              )}
              title={`Target: ${friendlyDate(goal.targetDate!)}`}
            >
              <Flag size={12} />
              {fmt(goal.targetDate!, 'd MMM yyyy')} · {target.text}
            </span>
          )}
          {manual ? (
            <span className="ml-auto flex items-center gap-1">
              <span className="mr-1">Set by hand</span>
              <NudgeButton icon={Minus} label={`Lower progress of ${goal.title}`} onClick={() => nudgeGoal(goal.id, -10)} />
              <NudgeButton icon={Plus} label={`Raise progress of ${goal.title}`} onClick={() => nudgeGoal(goal.id, 10)} />
            </span>
          ) : (
            <span className={cn(!target && 'py-3')}>{linked.length ? `From ${linked.length} linked ${linked.length === 1 ? 'item' : 'items'}` : 'Nothing linked yet'}</span>
          )}
        </div>

        {!manual && linked.length > 0 && (
          <ul className="relative mt-1 border-t border-line pt-1">
            {linked.slice(0, MAX_ROWS).map((row) => (
              <LinkedItem key={row.ref.id} row={row} today={today} />
            ))}
            {linked.length > MAX_ROWS && (
              <li>
                <Pressable
                  onClick={() => openEdit({ kind: 'goal', id: goal.id })}
                  className="flex min-h-11 w-full items-center px-3 text-left text-sm text-faint hover:text-dim"
                >
                  +{linked.length - MAX_ROWS} more
                </Pressable>
              </li>
            )}
          </ul>
        )}
        {!manual && linked.length === 0 && (
          <Pressable
            onClick={() => openEdit({ kind: 'goal', id: goal.id })}
            className="relative mx-1 mt-1 mb-1 flex min-h-11 items-center gap-2 rounded-[14px] border border-dashed border-line px-3 text-left text-sm text-faint hover:text-dim"
          >
            <Plus size={16} /> Link tasks or habits so progress fills in by itself
          </Pressable>
        )}

        {ready && (
          <div className="relative mt-auto px-1 pt-2 pb-1">
            <Button variant="primary" icon={Trophy} className="w-full" onClick={() => setGoalAchieved(goal.id, true)}>
              Mark as achieved
            </Button>
          </div>
        )}
      </Card>
    </motion.div>
  )
}

function NudgeButton({ icon: Icon, label, onClick }: { icon: typeof Plus; label: string; onClick: () => void }) {
  return (
    <Pressable
      onClick={onClick}
      aria-label={label}
      pressScale={0.85}
      className="flex size-11 items-center justify-center rounded-full text-dim hover:bg-surface-strong hover:text-fg"
    >
      <span className="flex size-8 items-center justify-center rounded-full border border-line bg-surface">
        <Icon size={15} />
      </span>
    </Pressable>
  )
}

/** One linked task, deadline, period or habit inside a goal card. */
function LinkedItem({ row, today }: { row: LinkedRow; today: DateStr }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const color = cat(row.categoryId).color
  const checkable = row.type === 'task' || row.type === 'deadline' || row.type === 'event'
  const Icon = row.type === 'habit' ? Flame : EVENT_ICON[row.type]
  return (
    <li className="flex items-center gap-1 rounded-[16px] hover:bg-surface" style={{ '--c': color } as React.CSSProperties}>
      {checkable ? (
        <CheckCircle
          checked={row.state === 'done'}
          skipped={row.state === 'skipped'}
          color={color}
          label={`${row.state === 'done' ? 'Undo' : 'Complete'} ${row.title}`}
          onToggle={() => toggleEventDone(row.ref.id)}
        />
      ) : row.type === 'habit' ? (
        <span className="flex size-11 shrink-0 items-center justify-center">
          <ProgressRing value={row.ratio ?? 0} size={26} stroke={3} color={color} />
        </span>
      ) : (
        <span className="flex size-11 shrink-0 items-center justify-center">
          {row.state === 'skipped' ? <SkipForward size={16} className="text-faint" /> : <Icon size={17} className="cat-text" />}
        </span>
      )}
      <Pressable
        pressScale={0.985}
        onClick={() => openEdit(row.ref)}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 pr-3 text-left"
      >
        <span className={cn('min-w-0 flex-1 truncate text-sm', (row.state === 'done' || row.state === 'skipped') && 'text-faint line-through')}>
          {row.title}
        </span>
        <span className="num shrink-0 text-[11px] text-faint">
          {row.type === 'habit' ? (
            <span className="flex items-center gap-1.5">
              {Math.round((row.ratio ?? 0) * 100)}% <span className="text-faint/70">30d</span>
              {row.streak ? (
                <span className="flex items-center gap-0.5 text-warn">
                  <Flame size={11} />
                  {row.streak}
                </span>
              ) : null}
            </span>
          ) : row.type === 'period' && row.date ? (
            row.date < today ? 'ended' : `until ${fmt(row.date, 'd MMM')}`
          ) : row.date ? (
            friendlyShort(row.date, today)
          ) : null}
        </span>
      </Pressable>
    </li>
  )
}

function friendlyShort(date: DateStr, today: DateStr): string {
  const d = daysBetween(today, date)
  if (d === 0) return 'today'
  if (d === 1) return 'tomorrow'
  if (d === -1) return 'yesterday'
  return fmt(date, date.slice(0, 4) === today.slice(0, 4) ? 'd MMM' : 'd MMM yy')
}

/** A finished goal: small, with a trophy. Tap to open (and reopen it if needed). */
export function AchievedRow({ view }: { view: GoalView }) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const c = cat(view.goal.categoryId)
  return (
    <Pressable
      pressScale={0.985}
      onClick={() => openEdit({ kind: 'goal', id: view.goal.id })}
      className="flex min-h-14 w-full items-center gap-3 rounded-[18px] px-3 text-left hover:bg-surface"
      style={{ '--c': c.color } as React.CSSProperties}
    >
      <span className="cat-soft flex size-9 shrink-0 items-center justify-center rounded-full border">
        <Trophy size={16} className="cat-text" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{view.goal.title}</span>
        <span className="block text-xs text-faint">{c.name}</span>
      </span>
      <Sparkles size={16} className="shrink-0 text-warn" />
    </Pressable>
  )
}
