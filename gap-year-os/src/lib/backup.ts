import { APP_NAME } from '../config'
import { snapshot } from '../store/data'
import { DATA_VERSION, migrate } from '../store/migrations'
import type { AppData } from '../store/types'
import { today } from './dates'

/** Marks backup files so we can recognise them on import. */
const BACKUP_TAG = 'gap-year-os-backup'

export function makeBackupJson(): string {
  return JSON.stringify(
    { app: BACKUP_TAG, version: DATA_VERSION, exportedAt: new Date().toISOString(), data: snapshot() },
    null,
    2,
  )
}

/** Saves a backup file. On iPhone/iPad this opens the share sheet ("Save to Files"). */
export async function exportBackup(): Promise<void> {
  const json = makeBackupJson()
  const filename = `${APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-backup-${today()}.json`
  const file = new File([json], filename, { type: 'application/json' })
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // the user closed the share sheet
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/**
 * Reads a backup file's text and returns clean, up-to-date data.
 * Throws an Error with a friendly message if the file isn't a usable backup.
 */
export function parseBackup(text: string): AppData {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error("This file isn't a valid backup (it isn't JSON).")
  }
  if (!json || typeof json !== 'object') throw new Error("This file isn't a valid backup.")
  const obj = json as Record<string, unknown>

  // Our backup format: { app, version, data }
  // Also accepted: the raw saved format { state, version } or bare data.
  let data: unknown
  let version: number
  if (obj.app === BACKUP_TAG) {
    data = obj.data
    version = Number(obj.version) || 0
  } else if (obj.state && typeof obj.state === 'object') {
    data = obj.state
    version = Number(obj.version) || 0
  } else {
    data = obj
    version = DATA_VERSION
  }
  if (version > DATA_VERSION) {
    throw new Error('This backup was made by a newer version of the app. Update the app first.')
  }
  const d = data as Record<string, unknown> | undefined
  if (!d || !['categories', 'events', 'habits', 'goals'].some((k) => Array.isArray(d[k]))) {
    throw new Error("This file doesn't contain any planner data.")
  }
  return migrate(data, version)
}
