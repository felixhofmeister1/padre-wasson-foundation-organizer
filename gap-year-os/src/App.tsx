import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { Background } from './components/layout/Background'
import { Fab } from './components/layout/Fab'
import { SideRail } from './components/layout/SideRail'
import { TabBar } from './components/layout/TabBar'
import { GoalsScreen } from './screens/GoalsScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { TimelineScreen } from './screens/TimelineScreen'
import { TodayScreen } from './screens/TodayScreen'
import { WeekScreen } from './screens/WeekScreen'
import { ConfirmHost } from './components/ui/confirm'
import { ToastHost } from './components/ui/toast'
import { ItemSheet } from './features/editor/ItemSheet'
import { SearchSheet } from './features/search/SearchSheet'
import { useReminders } from './lib/reminders'
import { useShortcuts } from './lib/useShortcuts'
import { useTheme } from './lib/useTheme'
import { useUI } from './store/ui'

export default function App() {
  useTheme()
  const tab = useUI((s) => s.tab)
  const settingsOpen = useUI((s) => s.settingsOpen)
  const screenKey = settingsOpen ? 'settings' : tab
  const openSearch = useUI((s) => s.openSearch)
  const openCreate = useUI((s) => s.openCreate)
  const openQuickAdd = () => openCreate()
  useShortcuts()
  useReminders()

  return (
    // reducedMotion="user": animations are toned down when the device asks for less motion.
    <MotionConfig reducedMotion="user">
      <Background />
      <SideRail onSearch={openSearch} />

      <main className="relative z-10 min-h-full md:pl-[100px] lg:pl-[228px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={screenKey}
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.8 }}
          >
            {screenKey === 'today' && <TodayScreen onSearch={openSearch} />}
            {screenKey === 'timeline' && <TimelineScreen onSearch={openSearch} />}
            {screenKey === 'week' && <WeekScreen onSearch={openSearch} />}
            {screenKey === 'goals' && <GoalsScreen onSearch={openSearch} />}
            {screenKey === 'settings' && <SettingsScreen onSearch={openSearch} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <Fab onClick={openQuickAdd} />
      <TabBar />
      <ItemSheet />
      <SearchSheet />
      <ToastHost />
      <ConfirmHost />
    </MotionConfig>
  )
}
