import confetti from 'canvas-confetti'

/** Confetti burst for finishing the day. Skipped automatically if the device asks for reduced motion. */
export function celebrate(colors: string[]): void {
  const palette = colors.length ? colors : ['#a78bfa', '#22d3ee', '#a3e635', '#fbbf24', '#ff7a6b']
  const base = { colors: palette, disableForReducedMotion: true, zIndex: 90, ticks: 220, scalar: 0.9 }
  confetti({ ...base, particleCount: 70, spread: 70, startVelocity: 42, origin: { x: 0.5, y: 0.35 } })
  setTimeout(() => {
    confetti({ ...base, particleCount: 40, angle: 60, spread: 55, origin: { x: 0, y: 0.6 } })
    confetti({ ...base, particleCount: 40, angle: 120, spread: 55, origin: { x: 1, y: 0.6 } })
  }, 180)
}
