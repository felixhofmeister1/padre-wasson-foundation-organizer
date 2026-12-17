import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Flag, Plus, Target, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Screen } from '../components/layout/Screen'
import { ScreenHeader } from '../components/layout/ScreenHeader'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ProgressRing } from '../components/ui/ProgressRing'
import { Pressable } from '../components/ui/Pressable'
import { AchievedRow, GoalCard } from '../features/goals/GoalCard'
import { useGoalsData, type GoalView } from '../features/goals/useGoalsData'
import { cn } from '../lib/cn'
import { daysBetween, fmt } from '../lib/dates'
import { useIsWide } from '../lib/useMediaQuery'
import { useToday } from '../lib/useToday'
import type { Category } from '../store/types'
import { useUI } from '../store/ui'

export function GoalsScreen({ onSearch }: { onSearch: () => void }) {
  const day = useToday()
  const data = useGoalsData(day)
  const openCreate = useUI((s) => s.openCreate)
  const [showAchieved, setShowAchieved] = useState(false)
  const wide = useIsWide()
  const columns = wide ? splitColumns(data.groups) : [data.groups]

  return (
    <Screen>
      <ScreenHeader
        eyebrow={
          data.total ? (
            <>
              {data.active.length} active <span className="text-faint/60">·</span> {data.achieved.length} achieved
            </>
          ) : (
            'The big picture'
          )
        }
        title="Goals"
        right={data.total ? <Button icon={Plus} onClick={() => openCreate({ kind: 'goal' })}>New goal</Button> : undefined}
        onSearch={onSearch}
      />

      {data.total === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title="What do you want this year to add up to?"
            text="Goals are the big things, like getting into uni or running a half marathon. Link tasks and daily habits to a goal and its progress fills in by itself."
            action="Add your first goal"
            onAction={() => openCreate({ kind: 'goal' })}
          />
        </Card>
      ) : (
        <div className="space-y-8">
          {data.active.length > 0 && <Overview data={data} day={day} />}

          {/* Category groups: one list on phones, two balanced columns on iPad and desktop. */}
          {data.groups.length > 0 && (
            <div className="grid grid-cols-1 items-start gap-x-6 md:grid-cols-2">
              {columns.map((col, i) => (
                <div key={i} className="min-w-0 space-y-8">
                  {col.map(({ category, goals }) => (
                    <GoalGroup key={category.id} category={category} goals={goals} day={day} />
                  ))}
                </div>
              ))}
            </div>
          )}

          {data.active.length === 0 && (
            <Card>
              <EmptyState
                compact
                icon={Trophy}
                title="Every goal achieved"
                text="Time to aim for the next one."
                action="Add a goal"
                onAction={() => openCreate({ kind: 'goal' })}
              />
            </Card>
          )}

          {data.emptyCategories.length > 0 && data.active.length > 0 && (
            <section>
              <h2 className="label mb-3 px-1">Add a goal in</h2>
              <div className="flex flex-wrap gap-2">
                {data.emptyCategories.map((c) => (
                  <Pressable
                    key={c.id}
                    onClick={() => openCreate({ kind: 'goal', categoryId: c.id })}
                    className="flex min-h-11 items-center gap-2 rounded-full border border-dashed border-line-strong px-4 text-sm text-dim hover:text-fg"
                    style={{ '--c': c.color } as React.CSSProperties}
                  >
                    <span className="cat-dot size-2 rounded-full" />
                    {c.name}
                    <Plus size={14} className="text-faint" />
                  </Pressable>
                ))}
              </div>
            </section>
          )}

          {data.achieved.length > 0 && (
            <section>
              <Pressable
                onClick={() => setShowAchieved((v) => !v)}
                aria-expanded={showAchieved}
                className="flex min-h-11 w-full items-center gap-2 px-1 text-left"
              >
                <Trophy size={15} className="text-warn" />
                <h2 className="label">Achieved</h2>
                <span className="num text-xs text-faint">{data.achieved.length}</span>
                <ChevronDown size={16} className={cn('ml-auto text-faint transition-transform', showAchieved && 'rotate-180')} />
              </Pressable>
              <AnimatePresence initial={false}>
                {showAchieved && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <Card className="mt-2 p-1.5">
                      {data.achieved.map((v) => (
                        <AchievedRow key={v.goal.id} view={v} />
                      ))}
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}
        </div>
      )}
    </Screen>
  )
}

/** The "mission control" summary at the top: average progress and the next target date. */
function Overview({ data, day }: { data: ReturnType<typeof useGoalsData>; day: string }) {
  const openEdit = useUI((s) => s.openEdit)
  const next = data.next
  const daysLeft = next ? daysBetween(day, next.goal.targetDate!) : 0
  return (
    <Card className="overflow-hidden p-5 md:p-6">
      <div className="pointer-events-none absolute -top-24 -left-10 h-56 w-72 rounded-full bg-accent/20 blur-[70px]" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <ProgressRing value={data.average / 100} size={88} stroke={7}>
            <span className="num text-xl font-semibold">
              {data.average}
              <span className="text-xs text-dim">%</span>
            </span>
          </ProgressRing>
          <div>
            <div className="label">Overall</div>
            <div className="mt-1 text-[15px] text-dim">
              Average across {data.active.length} active {data.active.length === 1 ? 'goal' : 'goals'}
            </div>
          </div>
        </div>
        {next && (
          <Pressable
            pressScale={0.98}
            onClick={() => openEdit({ kind: 'goal', id: next.goal.id })}
            className="flex min-h-16 items-center gap-3 rounded-[20px] border border-line bg-surface px-4 py-3 text-left sm:ml-auto sm:max-w-[55%]"
          >
            <Flag size={18} className="shrink-0 text-warn" />
            <span className="min-w-0">
              <span className="label block">Next target</span>
              <span className="block truncate text-[15px] font-medium">{next.goal.title}</span>
              <span className="num block text-xs text-faint">
                {fmt(next.goal.targetDate!, 'EEE d MMM')} · {daysLeft === 0 ? 'today' : daysLeft === 1 ? 'tomorrow' : `in ${daysLeft} days`}
              </span>
            </span>
          </Pressable>
        )}
      </div>
    </Card>
  )
}

type Group = { category: Category; goals: GoalView[] }

/** Share the groups out over two columns so both end up about as tall (order is kept within each column). */
function splitColumns(groups: Group[]): Group[][] {
  const cols: Group[][] = [[], []]
  const height = [0, 0]
  const weight = (g: Group) => 1 + g.goals.reduce((n, v) => n + 3 + (v.goal.description ? 1 : 0) + Math.min(v.linked.length, 5), 0)
  for (const g of groups) {
    const i = height[0] <= height[1] ? 0 : 1
    cols[i].push(g)
    height[i] += weight(g)
  }
  return cols
}

function GoalGroup({ category, goals, day }: Group & { day: string }) {
  const openCreate = useUI((s) => s.openCreate)
  return (
    <section style={{ '--c': category.color } as React.CSSProperties}>
      <div className="mb-3 flex min-h-11 items-center gap-2.5 px-1">
        <span className="cat-dot size-2.5 rounded-full" />
        <h2 className="text-[15px] font-semibold tracking-tight">{category.name}</h2>
        <span className="num text-xs text-faint">{goals.length}</span>
        <IconButton
          icon={Plus}
          size={18}
          label={`Add a goal in ${category.name}`}
          onClick={() => openCreate({ kind: 'goal', categoryId: category.id })}
          className="-mr-2 ml-auto"
        />
      </div>
      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence initial={false}>
          {goals.map((v) => (
            <GoalCard key={v.goal.id} view={v} today={day} />
          ))}
        </AnimatePresence>
      </div>
    </section>
  )
}
