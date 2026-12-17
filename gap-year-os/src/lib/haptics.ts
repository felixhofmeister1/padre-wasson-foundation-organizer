/**
 * A tiny tap "buzz" where the device supports it (Android).
 * iPhone/iPad browsers ignore this, so every press also has a visual bounce.
 */
export function buzz(pattern: number | number[] = 8): void {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern)
  } catch {
    /* not supported: ignore */
  }
}
