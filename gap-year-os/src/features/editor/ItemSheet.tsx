import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Link as LinkIcon, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { KIND_META } from '../../components/items/meta'
import { Button } from '../../components/ui/Button'
import { Pressable } from '../../components/ui/Pressable'
import { Segmented } from '../../components/ui/Segmented'
import { Sheet } from '../../components/ui/Sheet'
import { toast } from '../../components/ui/toast'
import { cn } from '../../lib/cn'
import { addDays, today } from '../../lib/dates'
import { goalProgress } from '../../lib/goals'
import { useData } from '../../store/data'
import { useUI, type EditorState, type Kind } from '../../store/ui'
import { deleteItem } from '../actions'
import { blankDraft, draftFromItem, saveDraft, type Draft } from './draft'
import {
  CategoryPicker,
  Chip,
  DateChips,
  DateInput,
  Field,
  RecurrenceEditor,
  ReminderSelect,
  TargetEditor,
  TimeInput,
  Toggle,
  TypePicker,
} from './fields'
import { LinkPicker } from './LinkPicker'
import { StatusActions } from './StatusActions'

const ALL_KINDS: Kind[] = ['task', 'event', 'deadline', 'period', 'habit', 'goal']
const EVENT_KINDS: Kind[] = ['task', 'event', 'deadline', 'period']

/**
 * The one sheet for creating and editing anything.
 * It stays mounted while closing so the slide-out animation can play.
 */
export function ItemSheet() {
  const editor = useUI((s) => s.editor)
  const session = useUI((s) => s.editorSession)
  const last = useRef<EditorState | null>(null)
  if (editor) last.current = editor
  if (!last.current) return null
  return <EditorSession key={session} editor={last.current} open={!!editor} />
}

function EditorSession({ editor, open }: { editor: EditorState; open: boolean }) {
  const close = useUI((s) => s.closeEditor)
  const remember = useUI((s) => s.remember)
  const lastKind = useUI((s) => s.lastKind)
  const lastCategoryId = useUI((s) => s.lastCategoryId)
  const categories = useData((s) => s.categories)

  const [draft, setDraft] = useState<Draft | null>(() => {
    if (editor.mode === 'edit') return draftFromItem(editor.ref)
    const cat = categories.some((c) => c.id === lastCategoryId) ? lastCategoryId! : categories[0].id
    return blankDraft(editor.defaults, lastKind, cat)
  })
  const [moreOpen, setMoreOpen] = useState(() => {
    if (!draft || editor.mode === 'create') return false
    return !!(draft.notes || draft.link || draft.reminder !== undefined || (draft.kind !== 'event' && draft.time) || (draft.kind === 'event' && !draft.repeats && draft.endDate))
  })

  if (!draft) {
    // The item was deleted elsewhere.
    return null
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  const kind = draft.kind
  const meta = KIND_META[kind]
  const editing = editor.mode === 'edit' ? editor.ref : undefined
  const canSave = draft.title.trim().length > 0

  const changeKind = (k: Kind) => {
    const patch: Partial<Draft> = { kind: k }
    if (k === 'period' && (!draft.endDate || draft.endDate < draft.date)) patch.endDate = addDays(draft.date, 30)
    // The end date a period fills in shouldn't silently turn a task or event into a multi-day one.
    if (draft.kind === 'period' && k !== 'period') patch.endDate = undefined
    set(patch)
  }

  const save = () => {
    if (!canSave) return
    const ref = saveDraft(draft, editing)
    remember(draft.kind, draft.categoryId)
    close()
    if (!editing) {
      toast(`Added “${draft.title.trim()}”`, {
        label: 'Undo',
        onClick: () => {
          const s = useData.getState()
          if (ref.kind === 'event') s.deleteEvent(ref.id)
          else if (ref.kind === 'habit') s.deleteHabit(ref.id)
          else s.deleteGoal(ref.id)
        },
      })
    }
  }

  const remove = () => {
    if (!editing) return
    close()
    deleteItem(editing)
  }

  const askNotificationPermission = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {})
    }
  }

  const title = editing ? `Edit ${editing.kind === 'event' && draft.repeats ? 'recurring item' : meta.label.toLowerCase()}` : 'New'

  return (
    <Sheet
      open={open}
      onClose={close}
      title={title}
      size="lg"
      footer={
        <div className="flex gap-3">
          {editing && (
            <Button variant="danger" icon={Trash2} onClick={remove} aria-label="Delete" className="px-4">
              <span className="hidden sm:inline">Delete</span>
            </Button>
          )}
          <Button variant="primary" size="lg" onClick={save} disabled={!canSave} className="flex-1">
            {editing ? 'Save changes' : `Add ${meta.label.toLowerCase()}`}
          </Button>
        </div>
      }
    >
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {editing && <StatusActions item={editing} date={editor.mode === 'edit' ? editor.date : undefined} onDone={close} />}

        {!editing && <TypePicker value={kind} onChange={changeKind} kinds={ALL_KINDS} />}
        {editing?.kind === 'event' && <TypePicker value={kind} onChange={changeKind} kinds={EVENT_KINDS} />}

        <input
          // Large title field; Enter saves.
          autoFocus={!editing && window.matchMedia('(pointer: fine)').matches}
          value={draft.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder={meta.placeholder}
          aria-label="Title"
          maxLength={120}
          enterKeyHint="done"
          className="w-full rounded-[20px] border border-line bg-surface px-5 py-4 text-[22px] font-semibold tracking-tight outline-none placeholder:font-normal placeholder:text-faint focus:border-accent/60 focus:bg-surface-strong"
        />

        <Field label="Category">
          <CategoryPicker value={draft.categoryId} onChange={(categoryId) => set({ categoryId })} />
        </Field>

        {/* ---------- when ---------- */}
        {(kind === 'task' || kind === 'deadline') && (
          <Field label={kind === 'deadline' ? 'Due' : 'Day'}>
            <DateChips value={draft.date} onChange={(date) => set({ date })} />
            <DateInput label="Date" value={draft.date} onChange={(date) => set({ date })} />
          </Field>
        )}

        {kind === 'event' && (
          <>
            <Field label="When">
              <Segmented
                value={draft.repeats ? 'repeats' : 'once'}
                onChange={(v) => set({ repeats: v === 'repeats' })}
                options={[
                  { value: 'once', label: 'Once' },
                  { value: 'repeats', label: 'Repeats' },
                ]}
              />
              {draft.repeats ? (
                <div className="space-y-3 pt-1">
                  <RecurrenceEditor value={draft.recurrence} onChange={(recurrence) => set({ recurrence })} />
                  <div className="grid grid-cols-2 gap-3">
                    <DateInput label="Starts" value={draft.date} onChange={(date) => set({ date })} />
                    <DateInput
                      label="Ends"
                      placeholder="No end"
                      value={draft.endDate}
                      min={draft.date}
                      onChange={(endDate) => set({ endDate })}
                      onClear={() => set({ endDate: undefined })}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <DateChips value={draft.date} onChange={(date) => set({ date })} />
                  <DateInput label="Date" value={draft.date} onChange={(date) => set({ date })} />
                </>
              )}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <TimeInput label="Start time" value={draft.time} onChange={(time) => set({ time })} placeholder="All day" />
              {draft.time && <TimeInput label="End time" value={draft.endTime} onChange={(endTime) => set({ endTime })} placeholder="End time" />}
            </div>
          </>
        )}

        {kind === 'period' && (
          <Field label="From – to">
            <div className="grid grid-cols-2 gap-3">
              <DateInput
                label="Starts"
                value={draft.date}
                onChange={(date) => set({ date, endDate: draft.endDate && draft.endDate < date ? date : draft.endDate })}
              />
              <DateInput label="Ends" value={draft.endDate} min={draft.date} onChange={(endDate) => set({ endDate })} />
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['1 week', 6],
                  ['1 month', 29],
                  ['3 months', 90],
                  ['6 months', 181],
                ] as const
              ).map(([label, days]) => (
                <Chip key={label} active={draft.endDate === addDays(draft.date, days)} onClick={() => set({ endDate: addDays(draft.date, days) })}>
                  {label}
                </Chip>
              ))}
            </div>
          </Field>
        )}

        {kind === 'habit' && (
          <>
            <Field label="How often">
              <RecurrenceEditor value={draft.recurrence} onChange={(recurrence) => set({ recurrence })} />
            </Field>
            <TargetEditor
              enabled={draft.hasTarget}
              onEnabled={(hasTarget) => set({ hasTarget })}
              amount={draft.targetAmount}
              onAmount={(targetAmount) => set({ targetAmount })}
              unit={draft.targetUnit}
              onUnit={(targetUnit) => set({ targetUnit })}
              changes={draft.targetChanges}
              onChanges={(targetChanges) => set({ targetChanges })}
              start={draft.date}
            />
          </>
        )}

        {kind === 'goal' && <GoalFields draft={draft} set={set} />}

        {/* ---------- more ---------- */}
        {kind !== 'goal' && (
          <div>
            <Pressable
              onClick={() => setMoreOpen(!moreOpen)}
              aria-expanded={moreOpen}
              pressScale={0.98}
              className="flex min-h-11 w-full items-center gap-2 px-1 text-sm font-medium text-dim hover:text-fg"
            >
              <ChevronDown size={18} className={cn('transition-transform', moreOpen && 'rotate-180')} />
              More
              <span className="text-faint">{moreSummary(kind)}</span>
            </Pressable>
            <AnimatePresence initial={false}>
              {moreOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 40 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-5 pt-3">
                    {(kind === 'task' || kind === 'deadline' || kind === 'habit') && (
                      <Field label={kind === 'habit' ? 'Usual time' : 'Time'}>
                        <TimeInput label="Time" value={draft.time} onChange={(time) => set({ time })} />
                      </Field>
                    )}
                    {kind === 'event' && !draft.repeats && (
                      <Field label="Lasts several days?">
                        <DateInput
                          label="Last day"
                          placeholder="Just one day"
                          value={draft.endDate}
                          min={draft.date}
                          onChange={(endDate) => set({ endDate })}
                          onClear={() => set({ endDate: undefined })}
                        />
                      </Field>
                    )}
                    {kind === 'habit' && (
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Starts">
                          <DateInput label="Starts" value={draft.date} onChange={(date) => set({ date })} />
                        </Field>
                        <Field label="Ends">
                          <DateInput
                            label="Ends"
                            placeholder="Keep going"
                            value={draft.endDate}
                            min={draft.date}
                            onChange={(endDate) => set({ endDate })}
                            onClear={() => set({ endDate: undefined })}
                          />
                        </Field>
                      </div>
                    )}
                    {kind !== 'period' && (
                      <Field label="Reminder">
                        <ReminderSelect
                          value={draft.reminder}
                          onChange={(reminder) => {
                            set({ reminder })
                            if (reminder !== undefined) askNotificationPermission()
                          }}
                        />
                        {draft.reminder !== undefined && (
                          <p className="px-1 text-xs leading-relaxed text-faint">
                            {draft.time || kind === 'habit' ? '' : 'No time set, so it uses 9:00. '}
                            Reminders show while the app is open (iPhone and iPad don’t allow offline web apps to
                            notify when closed).
                          </p>
                        )}
                      </Field>
                    )}
                    {(kind === 'deadline' || (kind === 'event' && !draft.repeats) || kind === 'period') && (
                      <Toggle
                        checked={draft.pinned}
                        onChange={(pinned) => set({ pinned })}
                        label="Countdown on Today"
                        hint={kind === 'period' ? 'Days until it starts' : 'Days remaining, as a card on Today'}
                      />
                    )}
                    <Field label="Notes">
                      <textarea className="field" value={draft.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Anything to remember…" />
                    </Field>
                    <Field label="Link">
                      <div className="relative flex items-center">
                        <LinkIcon size={17} className="pointer-events-none absolute left-4 text-faint" />
                        <input
                          className="field pl-11"
                          type="url"
                          inputMode="url"
                          value={draft.link}
                          onChange={(e) => set({ link: e.target.value })}
                          placeholder="https://…"
                        />
                        {draft.link && /^https?:\/\//.test(draft.link) && (
                          <a href={draft.link} target="_blank" rel="noreferrer noopener" className="absolute right-3 text-sm font-medium text-accent">
                            Open
                          </a>
                        )}
                      </div>
                    </Field>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {/* Lets the keyboard's Go/Enter key save. */}
        <button type="submit" hidden />
      </form>
    </Sheet>
  )
}

function moreSummary(kind: Kind): string {
  if (kind === 'period') return 'countdown, notes, link'
  if (kind === 'habit') return 'time, dates, reminder, notes'
  return 'time, reminder, notes, link'
}

function GoalFields({ draft, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
  const events = useData((s) => s.events)
  const habits = useData((s) => s.habits)
  const auto = goalProgress(
    {
      id: '',
      title: '',
      categoryId: '',
      progressMode: 'auto',
      progress: 0,
      linkedEventIds: draft.linkedEventIds,
      linkedHabitIds: draft.linkedHabitIds,
      status: 'active',
      createdAt: 0,
      updatedAt: 0,
    },
    events,
    habits,
    today(),
  )
  const linked = draft.linkedEventIds.length + draft.linkedHabitIds.length
  return (
    <>
      <Field label="Description">
        <textarea
          className="field"
          value={draft.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="Why it matters, what done looks like…"
        />
      </Field>
      <Field label="Target date (optional)">
        <DateInput
          label="Target date"
          placeholder="No date"
          value={draft.targetDate}
          onChange={(targetDate) => set({ targetDate })}
          onClear={() => set({ targetDate: undefined })}
        />
      </Field>
      <Field label="Progress">
        <Segmented
          value={draft.progressMode}
          onChange={(progressMode) => set({ progressMode })}
          options={[
            { value: 'auto', label: 'From linked items' },
            { value: 'manual', label: 'Set by hand' },
          ]}
        />
        {draft.progressMode === 'manual' ? (
          <div className="flex items-center gap-4 rounded-[18px] border border-line bg-surface px-4 py-3">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={draft.progress}
              onChange={(e) => set({ progress: Number(e.target.value) })}
              aria-label="Progress"
              className="h-11 flex-1 accent-[var(--accent)]"
            />
            <span className="num w-12 text-right text-lg font-semibold">{draft.progress}%</span>
          </div>
        ) : (
          <p className="px-1 text-sm text-dim">
            {linked ? (
              <>
                Currently <span className="num font-semibold text-fg">{auto}%</span>, worked out from {linked} linked{' '}
                {linked === 1 ? 'item' : 'items'}.
              </>
            ) : (
              'Link items below and progress fills in as you complete them.'
            )}
          </p>
        )}
      </Field>
      <Field label={`Linked items${linked ? ` · ${linked}` : ''}`}>
        <LinkPicker
          eventIds={draft.linkedEventIds}
          habitIds={draft.linkedHabitIds}
          onChange={(linkedEventIds, linkedHabitIds) => set({ linkedEventIds, linkedHabitIds })}
        />
      </Field>
    </>
  )
}

