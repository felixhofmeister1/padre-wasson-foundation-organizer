import { registerSW } from 'virtual:pwa-register'
import { toast } from '../components/ui/toast'

/**
 * Starts the service worker, which keeps a copy of the app on the device so it
 * opens without internet. When you deploy a new version, the app offers an
 * "Update" button instead of reloading by itself, so nothing you are typing is lost.
 */
export function startOfflineSupport(): void {
  // Ask the browser to never clear this app's saved data to free up space.
  void navigator.storage?.persist?.().catch(() => {})
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  const update = registerSW({
    onNeedRefresh() {
      toast('A new version is ready', { label: 'Update', onClick: () => void update(true) }, 0)
    },
    onOfflineReady() {
      toast('Ready to work offline')
    },
  })
}
