import { useCallback, useState } from 'react'

/**
 * useState backed by localStorage: for per-device view preferences (not
 * synced data, which lives in the collections). Falls back to memory when
 * storage is unavailable.
 */
export function useStoredState(key: string, initial: string) {
  const [value, setValue] = useState(() => {
    try {
      return localStorage.getItem(key) ?? initial
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (v: string) => {
      setValue(v)
      try {
        localStorage.setItem(key, v)
      } catch {
        // storage unavailable: keep it for this session only
      }
    },
    [key],
  )
  return [value, set] as const
}
