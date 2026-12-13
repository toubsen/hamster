import { createContext, useContext, useEffect, type RefObject } from 'react'

/** "Show me this item": scroll its row into view and flash it. */
export interface Spotlight {
  itemId: string
  /** When it was requested; also makes repeat requests for one item distinct. */
  at: number
}

/** Rows that mount later than this (e.g. after a tab switch) stay quiet. */
const FRESH_MS = 1000

export const spotlightOn = (itemId: string): Spotlight => ({ itemId, at: performance.now() })

export const SpotlightContext = createContext<Spotlight | null>(null)

const FLASH_MS = 1800
const SCROLL_FALLBACK_MS = 700

/** Run by each item row: when it is the spotlighted item, reveal and flash it. */
export function useSpotlight(ref: RefObject<HTMLElement | null>, itemId: string) {
  const spotlight = useContext(SpotlightContext)
  useEffect(() => {
    const el = ref.current
    if (!el || spotlight?.itemId !== itemId) return undefined
    if (performance.now() - spotlight.at > FRESH_MS) return undefined
    // An item can sit in more than one group; reveal the first row only.
    const first = document.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`)
    const scrolling = first === el && reveal(el)
    if (!scrolling) {
      flash(el)
      return undefined
    }
    // Flash once the row has arrived, not while it is still sliding in.
    let done = false
    const go = () => {
      if (done) return
      done = true
      flash(el)
    }
    window.addEventListener('scrollend', go, { once: true })
    const timer = setTimeout(go, SCROLL_FALLBACK_MS) // no scrollend in older Safari
    return () => {
      done = true
      window.removeEventListener('scrollend', go)
      clearTimeout(timer)
    }
  }, [ref, itemId, spotlight])
}

function flash(el: HTMLElement) {
  const accent = getComputedStyle(el).getPropertyValue('--color-accent')
  const ring = `inset 0 0 0 3px ${accent}`
  // No end keyframe: it fades back to the row's own style.
  el.animate(
    [
      { boxShadow: ring, offset: 0 },
      { boxShadow: ring, offset: 0.6 },
    ],
    { duration: FLASH_MS, easing: 'ease-out' },
  )
}

/**
 * Scroll so the element is visible between the sticky header and the toast
 * (or the tab bar). Returns whether it had to scroll.
 */
function reveal(el: HTMLElement): boolean {
  const sticky = document.querySelector<HTMLElement>('[data-sticky-top]')
  const below =
    document.querySelector<HTMLElement>('[data-toast]') ??
    document.querySelector<HTMLElement>('[data-tabbar]')
  // The row's own section header sticks below the sticky bar, so stay below it too.
  const header = el.closest('section')?.querySelector<HTMLElement>('[data-section-header]')
  const top = (sticky?.getBoundingClientRect().bottom ?? 0) + (header?.offsetHeight ?? 0)
  const bottom = below?.getBoundingClientRect().top ?? window.innerHeight
  const rect = el.getBoundingClientRect()
  if (rect.top >= top && rect.bottom <= bottom) return false
  const target = window.scrollY + rect.top - (top + (bottom - top - rect.height) / 2)
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: Math.max(0, target), behavior: smooth ? 'smooth' : 'auto' })
  return true
}
