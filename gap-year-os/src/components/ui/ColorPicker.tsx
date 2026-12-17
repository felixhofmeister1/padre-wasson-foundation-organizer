import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'
import { PALETTE } from '../../store/defaults'
import { Pressable } from './Pressable'

/** Neon swatches plus a "custom colour" well. */
export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const custom = !PALETTE.includes(value.toLowerCase())
  return (
    <div className="flex flex-wrap gap-2.5">
      {PALETTE.map((c) => {
        const active = c === value.toLowerCase()
        return (
          <Pressable
            key={c}
            aria-label={`Colour ${c}`}
            aria-pressed={active}
            onClick={() => onChange(c)}
            className="flex size-11 items-center justify-center rounded-full"
          >
            <span
              className={cn('flex size-8 items-center justify-center rounded-full transition-shadow', active && 'ring-2 ring-fg/80 ring-offset-2 ring-offset-transparent')}
              style={{ background: c, boxShadow: `0 0 16px -2px ${c}` }}
            >
              {active && <Check size={16} strokeWidth={3} className="text-[#0a0a18]" />}
            </span>
          </Pressable>
        )
      })}
      <label
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-full"
        aria-label="Custom colour"
        title="Custom colour"
      >
        <span
          className={cn('size-8 rounded-full border border-line-strong', custom && 'ring-2 ring-fg/80 ring-offset-2 ring-offset-transparent')}
          style={{
            background: custom ? value : 'conic-gradient(#f87171, #fbbf24, #a3e635, #22d3ee, #a78bfa, #f472b6, #f87171)',
          }}
        />
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
    </div>
  )
}
