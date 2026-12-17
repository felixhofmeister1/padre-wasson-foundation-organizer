import { AnimatePresence, motion } from 'framer-motion'
import { Check, CornerUpRight, Flame, RotateCcw, SkipForward, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ProgressRing } from '../../components/ui/ProgressRing'
import { addDays, friendlyDate, startOfWeek, today } from '../../lib/dates'
import { occursOn, statusOn } from '../../lib/events'
import { isDoneOn, isSkippedOn, progressOn, streak, targetOn } from '../../lib/habits'
import { useData } from '../../store/data'
import type { DateStr, ItemRef } from '../../store/types'
import { addToHabit, postpone, setEventStatus, skipHabit, toggleEventDone, toggleHabit, unskipHabit } from '../actions'
import { Chip, DateInput } from './fields'

/** Quick status buttons at the top of the editor: done, skip, postpone, log progress. */
export function StatusActions({ item, date, onDone }: { item: ItemRef; date?: DateStr; onDone: () => void }) {
  if (item.kind === 'habit') return <HabitStatus id={item.id} date={date ?? today()} />
  if (item.kind === 'goal') return <GoalStatus id={item.id} />
  return <EventStatus id={item.id} date={date} onDone={onDone} />
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="mb-5 rounded-[22px] border border-line bg-surface p-3">{children}</div>
}

function EventStatus({ id, date, onDone }: { id: string; date?: DateStr; onDone: () => void }) {
  const e = useData((s) => s.events.find((x) => x.id === id))
  const [postponing, setPostponing] = useState(false)
  if (!e) return null

  if (e.type === 'recurring') {
    const t = today()
    const day = date ?? (occursOn(e, t) ? t : undefined)
    if (!day) return null
    const st = statusOn(e, day)
    return (
      <Panel>
        <div className="mb-2 px-1 text-sm text-dim">
          <span className="num">{friendlyDate(day)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant={st === 'done' ? 'primary' : 'soft'} icon={Check} onClick={() => toggleEventDone(id, day)}>
            {st === 'done' ? 'Done' : 'Mark done'}
          </Button>
          <Button
            variant="soft"
            icon={st === 'skipped' ? RotateCcw : SkipForward}
            onClick={() => setEventStatus(id, st === 'skipped' ? 'open' : 'skipped', day)}
          >
            {st === 'skipped' ? 'Unskip' : 'Skip'}
          </Button>
        </div>
      </Panel>
    )
  }

  const done = e.status === 'done'
  const skipped = e.status === 'skipped'
  const move = (to: DateStr) => {
    postpone(id, to)
    onDone()
  }
  const t = today()
  const base = e.start > t ? e.start : t
  return (
    <Panel>
      <div className="grid grid-cols-3 gap-2">
        <Button variant={done ? 'primary' : 'soft'} icon={Check} onClick={() => toggleEventDone(id)}>
          Done
        </Button>
        <Button variant="soft" icon={skipped ? RotateCcw : SkipForward} onClick={() => setEventStatus(id, skipped ? 'open' : 'skipped')}>
          {skipped ? 'Unskip' : 'Skip'}
        </Button>
        <Button variant={postponing ? 'primary' : 'soft'} icon={CornerUpRight} onClick={() => setPostponing(!postponing)}>
          Move
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {postponing && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-3 pt-3">
              <div className="flex flex-wrap gap-2">
                <Chip onClick={() => move(addDays(t, 1))}>Tomorrow</Chip>
                <Chip onClick={() => move(addDays(base, 7))}>+1 week</Chip>
                <Chip onClick={() => move(addDays(startOfWeek(t), 7))}>Next Monday</Chip>
              </div>
              <DateInput label="Move to" placeholder="Pick a day…" onChange={move} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  )
}

function HabitStatus({ id, date }: { id: string; date: DateStr }) {
  const h = useData((s) => s.habits.find((x) => x.id === id))
  if (!h) return null
  const done = isDoneOn(h, date)
  const skipped = isSkippedOn(h, date)
  const target = targetOn(h, date)
  const value = h.history[date]?.value ?? 0
  const st = streak(h, today())
  const step = h.target?.unit === 'min' ? 5 : 1
  return (
    <Panel>
      <div className="mb-3 flex items-center gap-3 px-1">
        {target !== undefined && (
          <ProgressRing value={progressOn(h, date)} size={44} stroke={4} color="var(--accent)">
            <span className="num text-[10px]">{Math.round(progressOn(h, date) * 100)}%</span>
          </ProgressRing>
        )}
        <div className="min-w-0 flex-1 text-sm">
          <div className="num text-dim">{friendlyDate(date)}</div>
          {target !== undefined && (
            <div className="num font-semibold">
              {value} / {target} {h.target?.unit}
            </div>
          )}
        </div>
        <div className="num flex items-center gap-1.5 text-sm text-warn" title="Current streak">
          <Flame size={16} />
          {st.count} {st.unit === 'day' ? (st.count === 1 ? 'day' : 'days') : st.count === 1 ? 'week' : 'weeks'}
        </div>
      </div>
      {target !== undefined && !done && (
        <div className="mb-2 grid grid-cols-3 gap-2">
          <Button variant="soft" onClick={() => addToHabit(id, date, -step)} disabled={value <= 0}>
            −{step}
          </Button>
          <Button variant="soft" onClick={() => addToHabit(id, date, step)}>
            +{step}
          </Button>
          <Button variant="soft" onClick={() => addToHabit(id, date, step * 3)}>
            +{step * 3}
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant={done ? 'primary' : 'soft'} icon={Check} onClick={() => toggleHabit(id, date)}>
          {done ? 'Done' : 'Mark done'}
        </Button>
        <Button variant="soft" icon={skipped ? RotateCcw : SkipForward} onClick={() => (skipped ? unskipHabit(id, date) : skipHabit(id, date))}>
          {skipped ? 'Unskip' : 'Skip'}
        </Button>
      </div>
    </Panel>
  )
}

function GoalStatus({ id }: { id: string }) {
  const g = useData((s) => s.goals.find((x) => x.id === id))
  const update = useData((s) => s.updateGoal)
  if (!g) return null
  const done = g.status === 'done'
  return (
    <Panel>
      <Button
        variant={done ? 'primary' : 'soft'}
        icon={done ? RotateCcw : Trophy}
        onClick={() => update(id, { status: done ? 'active' : 'done' })}
        className="w-full"
      >
        {done ? 'Achieved! Tap to reopen' : 'Mark as achieved'}
      </Button>
    </Panel>
  )
}
