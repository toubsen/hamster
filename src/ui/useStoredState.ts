import { useCallback, useSyncExternalStore } from 'react'

/**
 * State backed by localStorage, for per-device view preferences (not synced
 * data, which lives in the collections). Every component using the same key
 * sees updates at once. Falls back to memory when storage is unavailable.
 */
const memory = new Map<string, string>()
const listeners = new Set<() => void>()

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem(key, value)
  } catch {
    // storage unavailable: kept in memory for this session
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Forget stored preferences, so their defaults apply again (e.g. after deleting all data). */
export function clearStoredState(keys: string[]) {
  for (const key of keys) {
    memory.delete(key)
    try {
      localStorage.removeItem(key)
    } catch {
      // storage unavailable
    }
  }
  for (const l of listeners) l()
}

export function useStoredState<T extends string>(
  key: string,
  initial: T,
  isValid?: (v: string) => v is T,
) {
  const raw = useSyncExternalStore(subscribe, () => read(key))
  const value: T = raw !== null && (!isValid || isValid(raw)) ? (raw as T) : initial
  const set = useCallback((v: T) => write(key, v), [key])
  return [value, set] as const
}
