import { useEffect } from 'react'
import { APP_BACKGROUND } from '../config'
import { useData } from '../store/data'

/** Applies the chosen theme (dark / light) to the page and the phone's status bar. */
export function useTheme(): void {
  const theme = useData((s) => s.settings.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#eef1f8' : APP_BACKGROUND)
  }, [theme])
}
