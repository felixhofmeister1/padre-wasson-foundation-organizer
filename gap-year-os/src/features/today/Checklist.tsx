import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, Diamond, Flame, Plus, Repeat, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Card } from '../../components/ui/Card'
import { CheckCircle } from '../../components/ui/CheckCircle'
import { EmptyState } from '../../components/ui/EmptyState'
import { Pressable } from '../../components/ui/Pressable'
import { celebrate } from '../../lib/celebrate'
import { cn } from '../../lib/cn'
import { today } from '../../lib/dates'
import { useCategoryLookup } from '../../lib/useCategories'
import type { DateStr } from '../../store/types'
import { useUI } from '../../store/ui'
import { toggleEventDone, toggleHabit } from '../actions'
import type { CheckItem } from './useTodayData'

const ICONS = { habit: Flame, task: CircleCheck, deadline: Diamond, recurring: Repeat }

/** "Daily goals": everything due today, tap the circle to tick it off. */
export function Checklist({
  items,
  doneCount,
  total,
  allDone,
  day,
}: {
  items: CheckItem[]
  doneCount: number
  total: number
  allDone: boolean
  day: DateStr
}) {
  const cat = useCategoryLookup()
  const openEdit = useUI((s) => s.openEdit)
  const openCreate = useUI((s) => s.openCreate)
  const [glow, setGlow] = useState(false)

  // Celebrate when the last goal of the day gets ticked off (not when the page opens).
  const wasAllDone = useRef(allDone)
  useEffect(() => {
    if (allDone && !wasAllDone.current) {
      celebrate([...new Set(items.map((i) => cat(i.categoryId).color))])
      setGlow(true)
      const t = setTimeout(() => setGlow(false), 2400)
      wasAllDone.current = allDone
      return () => clearTimeout(t)
    }
    wasAllDone.current = allDone
  }, [allDone, items, cat])

  const toggle = (item: CheckItem) => {
    if (item.ref.kind === 'habit') toggleHabit(item.ref.id, day)
    else toggleEventDone(item.ref.id, item.icon === 'recurring' ? day : undefined)
  }

  const pct = total ? doneCount / total : 0
  const when = day === today() ? 'today' : 'this day'

  return (
    <Card className={cn('overflow-hidden transition-shadow duration-700', glow && 'shadow-[0_0_80px_-10px_var(--accent)]')}>
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <div className="flex items-center gap-2">
          <h2 className="label">Daily goals</h2>
          <AnimatePresence>
            {allDone && (
              <motion.span
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"
              >
                <Sparkles size={13} /> All done
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {total > 0 && (
          <span className="num text-sm text-dim">
            <span className="text-fg">{doneCount}</span>/{total}
          </span>
        )}
      </div>
      {total > 0 && (
        <div className="mx-5 mt-3 h-1.5 overflow-hidden rounded-full bg-line">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #a78bfa, #22d3ee, #a3e635)', boxShadow: '0 0 12px rgba(167,139,250,.6)' }}
            initial={false}
            animate={{ width: `${pct * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          compact
          icon={CircleCheck}
          title={`Nothing on your list ${when}`}
          text={`Add a daily goal you want to build, or a task for ${when}.`}
          action="Add a daily goal"
          onAction={() => openCreate({ kind: 'habit' })}
        />
      ) : (
        <ul className="p-2 pt-3">
          {items.map((item) => {
            const c = cat(item.categoryId)
            const Icon = ICONS[item.icon]
            return (
              <motion.li
                key={item.key}
                layout="position"
                className="flex items-center gap-1 rounded-[20px] pr-2 transition-colors hover:bg-surface"
                style={{ '--c': c.color } as React.CSSProperties}
              >
                <CheckCircle
                  checked={item.done}
                  skipped={item.skipped}
                  color={c.color}
                  progress={item.progress}
                  label={`${item.done ? 'Undo' : 'Complete'} ${item.title}`}
                  onToggle={() => toggle(item)}
                />
                <Pressable
                  pressScale={0.985}
                  onClick={() => openEdit(item.ref, day)}
                  className="min-w-0 flex-1 py-3 pl-1 text-left"
                >
                  <span className="relative inline-block max-w-full truncate align-top text-[16px] font-medium">
                    <span className={cn('transition-colors duration-300', (item.done || item.skipped) && 'text-faint')}>{item.title}</span>
                    <motion.span
                      aria-hidden
                      className="absolute top-1/2 left-0 h-[1.5px] w-full origin-left bg-faint"
                      initial={false}
                      animate={{ scaleX: item.done ? 1 : 0 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    />
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 text-xs text-faint">
                    <Icon size={12} className="cat-text shrink-0" />
                    <span className="truncate">{item.skipped ? 'Skipped' : item.amount ?? item.meta}</span>
                    {item.time && <span className="num shrink-0">{item.time}</span>}
                  </span>
                </Pressable>
                {item.streak !== undefined && item.streak > 0 && (
                  <span className="num flex shrink-0 items-center gap-1 text-xs text-warn" title={`${item.streak} in a row`}>
                    <Flame size={13} />
                    {item.streak}
                  </span>
                )}
              </motion.li>
            )
          })}
          <li>
            <Pressable
              onClick={() => openCreate({ kind: 'task', date: day })}
              className="flex min-h-12 w-full items-center gap-3 rounded-[18px] pl-3.5 text-sm text-faint hover:text-dim"
            >
              <Plus size={18} /> Add for {when}
            </Pressable>
          </li>
        </ul>
      )}
    </Card>
  )
}
