import { create } from 'zustand'
import type { Zoom } from '../features/timeline/layout'

/** Timeline view options, remembered while the app is open. */
export const useTimelineView = create<{
  zoom: Zoom
  showClashes: boolean
  setZoom: (z: Zoom) => void
  toggleClashes: () => void
}>((set) => ({
  zoom: 'month',
  showClashes: true,
  setZoom: (zoom) => set({ zoom }),
  toggleClashes: () => set((s) => ({ showClashes: !s.showClashes })),
}))
