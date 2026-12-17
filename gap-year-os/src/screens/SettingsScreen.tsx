import { AnimatePresence, Reorder, motion, useDragControls } from 'framer-motion'
import { Download, GripVertical, Moon, Plus, ShieldCheck, Sun, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Screen } from '../components/layout/Screen'
import { ScreenHeader } from '../components/layout/ScreenHeader'
import { Button, IconButton } from '../components/ui/Button'
import { Card, SectionTitle } from '../components/ui/Card'
import { ColorPicker } from '../components/ui/ColorPicker'
import { confirm } from '../components/ui/confirm'
import { Pressable } from '../components/ui/Pressable'
import { Segmented } from '../components/ui/Segmented'
import { Sheet } from '../components/ui/Sheet'
import { toast } from '../components/ui/toast'
import { APP_NAME } from '../config'
import { exportBackup, parseBackup } from '../lib/backup'
import { useData } from '../store/data'
import { PALETTE } from '../store/defaults'
import { DATA_VERSION } from '../store/migrations'
import type { Category } from '../store/types'

export function SettingsScreen({ onSearch }: { onSearch: () => void }) {
  const settings = useData((s) => s.settings)
  const updateSettings = useData((s) => s.updateSettings)
  const counts = useData(
    useShallow((s) => ({ events: s.events.length, habits: s.habits.length, goals: s.goals.length })),
  )

  return (
    <Screen>
      <ScreenHeader title="Settings" eyebrow={APP_NAME} onSearch={onSearch} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
        <div className="space-y-8">
          <section>
            <SectionTitle>You</SectionTitle>
            <Card className="space-y-5 p-5">
              <label className="block space-y-2">
                <span className="text-sm text-dim">Your first name (for the greeting on Today)</span>
                <input
                  className="field"
                  value={settings.name}
                  maxLength={40}
                  placeholder="e.g. Felix"
                  onChange={(e) => updateSettings({ name: e.target.value })}
                />
              </label>
              <div className="space-y-2">
                <span className="text-sm text-dim">Appearance</span>
                <Segmented
                  value={settings.theme}
                  onChange={(theme) => updateSettings({ theme })}
                  options={[
                    { value: 'dark', label: 'Dark', icon: Moon },
                    { value: 'light', label: 'Light', icon: Sun },
                  ]}
                />
              </div>
            </Card>
          </section>

          <CategoriesSection />
        </div>

        <div className="space-y-8">
          <BackupSection />
          <section>
            <SectionTitle>Privacy</SectionTitle>
            <Card className="flex gap-4 p-5">
              <ShieldCheck className="mt-0.5 shrink-0 text-success" size={22} />
              <div className="space-y-2 text-sm leading-relaxed text-dim">
                <p>
                  Everything stays on this device. No account, no tracking, nothing is sent anywhere. Export a backup now
                  and then: if you clear your browser data, the planner is gone.
                </p>
                <p className="num text-xs text-faint">
                  {counts.events} items · {counts.habits} habits · {counts.goals} goals · data v{DATA_VERSION}
                </p>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </Screen>
  )
}

// ---------------------------------------------------------------------------

function CategoriesSection() {
  const categories = useData((s) => s.categories)
  const reorder = useData((s) => s.reorderCategories)
  const addCategory = useData((s) => s.addCategory)
  const [editing, setEditing] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  const add = () => {
    const color = PALETTE[categories.length % PALETTE.length]
    const id = addCategory('New category', color)
    setEditing(id)
  }

  return (
    <section>
      <SectionTitle right={<span className="text-xs text-faint">Drag to reorder</span>}>Categories</SectionTitle>
      <Card className="p-2">
        <Reorder.Group axis="y" values={categories.map((c) => c.id)} onReorder={reorder} className="space-y-1">
          {categories.map((c) => (
            <CategoryRow
              key={c.id}
              category={c}
              expanded={editing === c.id}
              onToggle={() => setEditing(editing === c.id ? null : c.id)}
              onDelete={() => setDeleting(c)}
              canDelete={categories.length > 1}
            />
          ))}
        </Reorder.Group>
        <Button variant="ghost" icon={Plus} onClick={add} className="mt-1 w-full justify-start px-4">
          Add category
        </Button>
      </Card>
      <DeleteCategorySheet category={deleting} onClose={() => setDeleting(null)} />
    </section>
  )
}

function CategoryRow({
  category,
  expanded,
  onToggle,
  onDelete,
  canDelete,
}: {
  category: Category
  expanded: boolean
  onToggle: () => void
  onDelete: () => void
  canDelete: boolean
}) {
  const update = useData((s) => s.updateCategory)
  const controls = useDragControls()
  const style = { '--c': category.color } as React.CSSProperties

  return (
    <Reorder.Item
      value={category.id}
      dragListener={false}
      dragControls={controls}
      className="relative rounded-[18px] bg-transparent"
      whileDrag={{ scale: 1.02, backgroundColor: 'var(--surface-strong)', zIndex: 5 }}
      style={style}
    >
      <div className="flex items-center gap-1">
        <div
          className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-faint active:cursor-grabbing"
          onPointerDown={(e) => controls.start(e)}
          aria-label={`Drag to reorder ${category.name}`}
        >
          <GripVertical size={18} />
        </div>
        <Pressable
          onClick={onToggle}
          aria-label={`Change colour of ${category.name}`}
          aria-expanded={expanded}
          className="flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <span className="cat-dot size-5 rounded-full" />
        </Pressable>
        <input
          className="min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 font-medium outline-none focus:bg-surface"
          value={category.name}
          aria-label="Category name"
          maxLength={32}
          onChange={(e) => update(category.id, { name: e.target.value })}
          onBlur={(e) => !e.target.value.trim() && update(category.id, { name: 'Untitled' })}
        />
        <IconButton
          icon={Trash2}
          label={`Delete ${category.name}`}
          size={18}
          onClick={onDelete}
          disabled={!canDelete}
          className="disabled:opacity-30"
        />
      </div>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3 pt-1 pb-3 pl-14">
              <ColorPicker value={category.color} onChange={(color) => update(category.id, { color })} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  )
}

function DeleteCategorySheet({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const categories = useData((s) => s.categories)
  const used = useData((s) =>
    category
      ? s.events.filter((e) => e.categoryId === category.id).length +
        s.habits.filter((h) => h.categoryId === category.id).length +
        s.goals.filter((g) => g.categoryId === category.id).length
      : 0,
  )
  const deleteCategory = useData((s) => s.deleteCategory)
  const others = categories.filter((c) => c.id !== category?.id)
  const [moveTo, setMoveTo] = useState('')
  const target = others.find((c) => c.id === moveTo) ?? others[0]

  const doDelete = () => {
    if (!category || !target) return
    deleteCategory(category.id, target.id)
    toast(`Deleted “${category.name}”`)
    onClose()
  }

  return (
    <Sheet open={!!category} onClose={onClose} title={`Delete “${category?.name ?? ''}”?`} size="sm">
      <div className="space-y-5 pt-1">
        {used > 0 ? (
          <label className="block space-y-2">
            <span className="text-sm leading-relaxed text-dim">
              {used} {used === 1 ? 'item uses' : 'items use'} this category. Move {used === 1 ? 'it' : 'them'} to:
            </span>
            <select className="field" value={target?.id} onChange={(e) => setMoveTo(e.target.value)}>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="text-sm text-dim">Nothing uses this category yet.</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="danger" icon={Trash2} onClick={doDelete}>
            Delete
          </Button>
        </div>
      </div>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------

function BackupSection() {
  const replaceAll = useData((s) => s.replaceAll)
  const resetAll = useData((s) => s.resetAll)
  const fileInput = useRef<HTMLInputElement>(null)

  const onImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const data = parseBackup(await file.text())
      const n = data.events.length + data.habits.length + data.goals.length
      const ok = await confirm({
        title: 'Replace everything with this backup?',
        text: `The backup has ${n} ${n === 1 ? 'entry' : 'entries'} and ${data.categories.length} categories. What you have now will be replaced.`,
        confirmLabel: 'Import',
      })
      if (ok) {
        replaceAll(data)
        toast('Backup imported')
      }
    } catch (e) {
      toast((e as Error).message)
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const onReset = async () => {
    const ok = await confirm({
      title: 'Delete all data?',
      text: 'Every goal, habit, event and your categories will be deleted from this device. This cannot be undone. Export a backup first if you might want it back.',
      confirmLabel: 'Delete all',
      danger: true,
    })
    if (ok) {
      resetAll()
      toast('All data deleted. Fresh start.')
    }
  }

  return (
    <section>
      <SectionTitle>Backup</SectionTitle>
      <Card className="space-y-3 p-5">
        <p className="pb-1 text-sm leading-relaxed text-dim">
          Save a backup file to keep your data safe or move it to another device.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button icon={Download} onClick={() => exportBackup()}>
            Export JSON
          </Button>
          <Button icon={Upload} onClick={() => fileInput.current?.click()}>
            Import JSON
          </Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => onImport(e.target.files?.[0])}
        />
        <div className="border-t border-line pt-4">
          <Button variant="danger" icon={Trash2} onClick={onReset} className="w-full">
            Delete all data
          </Button>
        </div>
      </Card>
    </section>
  )
}
