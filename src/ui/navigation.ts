import { useCallback, useEffect, useState } from 'react'

/**
 * What is on screen, kept in the browser history so the system Back button
 * (and the back gesture) closes sheets and screens instead of leaving the
 * app. Each "open" pushes one entry; closing from the UI goes back one entry,
 * so Back never reopens something that was closed. The URL stays unchanged.
 * (TanStack Start's router will take this over later.)
 */
export interface View {
  tab: 'home' | 'shop'
  manage: boolean
  editItemId: string | null
  newItemId: string | null
  /** Entries this app pushed below the current one. */
  depth: number
}

export const HOME: View = {
  tab: 'home',
  manage: false,
  editItemId: null,
  newItemId: null,
  depth: 0,
}

/**
 * The view to start with, from the history entry the page was loaded with
 * (a reload keeps tab and Manage; sheets are dropped). Unknown data → Home.
 */
export function initialView(state: unknown): View {
  if (!state || typeof state !== 'object') return HOME
  const s = state as Partial<View>
  return {
    ...HOME,
    tab: s.tab === 'shop' ? 'shop' : 'home',
    manage: s.manage === true,
    depth: typeof s.depth === 'number' && s.depth >= 0 ? s.depth : 0,
  }
}

type Patch = Partial<Omit<View, 'depth'>>

export function useNavigation() {
  const [view, setView] = useState<View>(() => {
    // Screens swap in place; the browser restoring old scroll positions on
    // Back would fight the app's own scrolling (spotlight, jump bar).
    history.scrollRestoration = 'manual'
    const v = initialView(history.state)
    history.replaceState(v, '') // idempotent, so fine to repeat in StrictMode
    return v
  })

  useEffect(() => {
    const onPop = (e: PopStateEvent) => setView(initialSheets(e.state))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /** Show something on top of the current view (one history entry). */
  const open = useCallback((patch: Patch) => {
    setView((v) => {
      // e.g. a double tap on ⚙: one entry is enough
      if (Object.entries(patch).every(([k, x]) => v[k as keyof View] === x)) return v
      const next = { ...v, ...patch, depth: v.depth + 1 }
      history.pushState(next, '')
      return next
    })
  }, [])

  /**
   * Leave the current view, as the Back button would. Without an entry of
   * ours to go back to (e.g. after a reload), apply `fallback` in place.
   */
  const close = useCallback(
    (fallback: Patch) => {
      if (view.depth > 0) {
        history.back()
        return
      }
      const next = { ...view, ...fallback, depth: 0 }
      history.replaceState(next, '')
      setView(next)
    },
    [view],
  )

  return { view, open, close }
}

/** Like initialView, but keeps open sheets: used when moving through history. */
function initialSheets(state: unknown): View {
  const v = initialView(state)
  if (!state || typeof state !== 'object') return v
  const s = state as Partial<View>
  return {
    ...v,
    editItemId: typeof s.editItemId === 'string' ? s.editItemId : null,
    newItemId: typeof s.newItemId === 'string' ? s.newItemId : null,
  }
}
