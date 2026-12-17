import { Plus } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { fmt, friendlyDate } from '../../lib/dates'
import type { DateStr } from '../../store/types'
import { useUI } from '../../store/ui'
import { Checklist } from '../today/Checklist'
import { Schedule } from '../today/Sections'
import { useTodayData } from '../today/useTodayData'

/** One day up close: tick off that day's goals (also for days you forgot) and see its plan. */
export function DaySheet({ date, onClose }: { date: DateStr | null; onClose: () => void }) {
  return (
    <Sheet open={date !== null} onClose={onClose} title={date ? <DayTitle date={date} /> : null} size="md">
      {date && <DayContent date={date} onClose={onClose} />}
    </Sheet>
  )
}

function DayTitle({ date }: { date: DateStr }) {
  return (
    <span className="flex flex-col">
      <span className="num text-[11px] font-normal tracking-[0.16em] text-faint uppercase">{friendlyDate(date)}</span>
      <span>{fmt(date, 'EEEE d MMMM')}</span>
    </span>
  )
}

function DayContent({ date, onClose }: { date: DateStr; onClose: () => void }) {
  const data = useTodayData(date)
  const openCreate = useUI((s) => s.openCreate)
  return (
    <div className="space-y-6 pb-2">
      <Checklist items={data.checklist} doneCount={data.doneCount} total={data.total} allDone={data.allDone} day={date} />
      <Schedule items={data.schedule} ongoing={data.ongoing} day={date} />
      <Button
        variant="soft"
        icon={Plus}
        className="w-full"
        onClick={() => {
          onClose()
          openCreate({ date })
        }}
      >
        Add something on this day
      </Button>
    </div>
  )
}
