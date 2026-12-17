import { useEffect } from 'react'
import { toast } from '../components/ui/toast'
import { useData } from '../store/data'
import { parseDate, today } from './dates'
import { occursOn, statusOn } from './events'
import { isDoneOn, isDueOn } from './habits'

/**
 * Reminders, checked every 30 seconds while the app is open.
 * A web app without a server can't wake itself up on iPhone/iPad when closed,
 * so reminders appear when the app is open (as a notification if allowed, plus a message in the app).
 */
const FIRED_KEY = 'gyos-reminders-fired'
const WINDOW_MS = 15 * 60_000 // a reminder still shows if you open the app up to 15 minutes late

function at(date: string, time: string | undefined, minutesBefore: number): number {
  const d = parseDate(date)
  const [h, m] = (time ?? '09:00').split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d.getTime() - minutesBefore * 60_000
}

function dueReminders(): { key: string; title: string; body: string }[] {
  const { events, habits } = useData.getState()
  const now = Date.now()
  const t = today()
  const out: { key: string; title: string; body: string }[] = []
  const check = (key: string, when: number, title: string, body: string) => {
    if (now >= when && now - when < WINDOW_MS) out.push({ key, title, body })
  }
  for (const e of events) {
    if (e.reminder === undefined) continue
    if (e.type === 'recurring') {
      // Today's and tomorrow's occurrence (a "1 day before" reminder fires today for tomorrow).
      for (const d of [t, tomorrow(t)]) {
        if (occursOn(e, d) && statusOn(e, d) === 'open') check(`${e.id}:${d}`, at(d, e.time, e.reminder), e.title, e.time ? `At ${e.time}` : 'Today')
      }
    } else if (e.status === 'open') {
      check(`${e.id}:${e.start}`, at(e.start, e.time, e.reminder), e.title, e.time ? `${e.start === t ? 'Today' : e.start} at ${e.time}` : 'Coming up')
    }
  }
  for (const h of habits) {
    if (h.reminder === undefined) continue
    if (isDueOn(h, t) && !isDoneOn(h, t)) check(`${h.id}:${t}`, at(t, h.time, h.reminder), h.title, 'Daily goal')
  }
  return out
}

function tomorrow(t: string): string {
  const d = parseDate(t)
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function notify(title: string, body: string) {
  toast(`${title} · ${body}`)
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' })
    else new Notification(title, { body })
  } catch {
    /* notifications not available here: the in-app message is enough */
  }
}

export function useReminders(): void {
  useEffect(() => {
    const run = () => {
      let fired: Record<string, number> = {}
      try {
        fired = JSON.parse(localStorage.getItem(FIRED_KEY) || '{}')
      } catch {
        fired = {}
      }
      let changed = false
      for (const r of dueReminders()) {
        if (fired[r.key]) continue
        fired[r.key] = Date.now()
        changed = true
        notify(r.title, r.body)
      }
      // Forget entries older than 3 days.
      for (const [k, v] of Object.entries(fired)) if (Date.now() - v > 3 * 86_400_000) delete fired[k], (changed = true)
      if (changed) localStorage.setItem(FIRED_KEY, JSON.stringify(fired))
    }
    run()
    const timer = setInterval(run, 30_000)
    document.addEventListener('visibilitychange', run)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', run)
    }
  }, [])
}
