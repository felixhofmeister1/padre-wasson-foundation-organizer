import { motion } from 'framer-motion'
import { CalendarRange, Diamond, Flame, Plus } from 'lucide-react'
import { Screen } from '../components/layout/Screen'
import { ScreenHeader } from '../components/layout/ScreenHeader'
import { Logo } from '../components/layout/SideRail'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { APP_NAME } from '../config'
import { Checklist } from '../features/today/Checklist'
import { Countdowns, Overdue, Schedule, UpNext } from '../features/today/Sections'
import { useTodayData } from '../features/today/useTodayData'
import { cn } from '../lib/cn'
import { fmt } from '../lib/dates'
import { useToday } from '../lib/useToday'
import { useData } from '../store/data'
import { useUI } from '../store/ui'

function greeting(name: string): string {
  const h = new Date().getHours()
  const part = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night'
  return name.trim() ? `${part}, ${name.trim()}` : part
}

export function TodayScreen({ onSearch }: { onSearch: () => void }) {
  const day = useToday()
  const name = useData((s) => s.settings.name)
  const data = useTodayData(day)

  return (
    <Screen>
      <ScreenHeader
        eyebrow={
          <>
            {greeting(name)} <span className="text-faint/60">·</span> W{fmt(day, 'I')}
          </>
        }
        title={
          <>
            {fmt(day, 'EEEE')}
            <span className="block text-dim">{fmt(day, 'd MMMM')}</span>
          </>
        }
        right={data.hasHabits ? <StreakBadge count={data.streak} /> : undefined}
        onSearch={onSearch}
      />

      {!data.hasAnything ? (
        <Welcome />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
          <div className="space-y-8">
            {/* On phones and iPad portrait, countdowns come first. */}
            <div className="lg:hidden">
              <Countdowns items={data.countdowns} day={day} />
            </div>
            <Overdue items={data.overdue} day={day} />
            <Checklist items={data.checklist} doneCount={data.doneCount} total={data.total} allDone={data.allDone} day={day} />
            <Schedule items={data.schedule} ongoing={data.ongoing} day={day} />
          </div>
          <div className="space-y-8">
            <div className="hidden lg:block">
              <Countdowns items={data.countdowns} day={day} />
            </div>
            <UpNext items={data.upNext} day={day} />
          </div>
        </div>
      )}
    </Screen>
  )
}

function StreakBadge({ count }: { count: number }) {
  return (
    <div
      className={cn(
        'glass flex h-11 items-center gap-1.5 rounded-full pr-3.5 pl-3',
        count > 0 ? 'text-warn' : 'text-faint',
      )}
      title={`${count} ${count === 1 ? 'day' : 'days'} in a row with all daily goals done`}
      aria-label={`Streak: ${count} ${count === 1 ? 'day' : 'days'}`}
    >
      <motion.span
        animate={count > 0 ? { scale: [1, 1.15, 1] } : {}}
        transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 2 }}
        className="flex"
      >
        <Flame size={18} fill={count > 0 ? 'currentColor' : 'none'} fillOpacity={0.25} />
      </motion.span>
      <span className="num text-base font-semibold">{count}</span>
      <span className="hidden text-xs text-dim sm:inline">day streak</span>
    </div>
  )
}

/** First-run screen: friendly, with one clear button. */
function Welcome() {
  const openCreate = useUI((s) => s.openCreate)
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}>
      <Card className="relative overflow-hidden px-6 py-12 text-center md:px-12 md:py-16">
        <div className="pointer-events-none absolute top-0 left-1/2 h-56 w-[80%] -translate-x-1/2 rounded-full bg-accent/25 blur-[80px]" />
        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <motion.div
            initial={{ scale: 0.6, rotate: -20, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.1 }}
            className="drop-shadow-[0_0_30px_rgba(167,139,250,0.55)]"
          >
            <Logo size={72} />
          </motion.div>
          <h2 className="mt-6 text-[28px] leading-tight font-semibold tracking-tight text-balance md:text-[32px]">Welcome to {APP_NAME}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-dim">
            Your gap year in one place: what to do today, and everything coming up. Start with one small thing you
            want to do every day.
          </p>
          <Button variant="primary" size="lg" icon={Plus} onClick={() => openCreate({ kind: 'habit' })} className="mt-8">
            Add your first daily goal
          </Button>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
            <span className="w-full pb-1 text-faint">or start with</span>
            <Button variant="soft" icon={Diamond} onClick={() => openCreate({ kind: 'deadline' })}>
              A deadline
            </Button>
            <Button variant="soft" icon={CalendarRange} onClick={() => openCreate({ kind: 'period' })}>
              A period
            </Button>
          </div>
        </div>
      </Card>
    </motion.div>
  )
}
