import { useEffect, useRef, useState } from 'react'
import { useHomeGroups } from '../data/hooks'
import { useT } from '../i18n'
import type { TagSet } from '../data/types'
import { sectionId, untaggedLabel } from './HomeView'
import { Chip, CountBadge, cx } from './kit'

/**
 * Horizontal chips under the quick-add field on Home: tap a location to
 * scroll to its section. The badge counts the needed items in it; the chip
 * of the section currently at the top is marked (aria-current).
 */
export function JumpBar({ groupBy }: { groupBy: TagSet | undefined }) {
  const groups = useHomeGroups(groupBy)
  const t = useT()
  const ids = groups.map(sectionId)
  const current = useCurrentSection(ids)
  const navRef = useRef<HTMLElement>(null)

  // Keep the current chip visible in the horizontally scrolling bar.
  useEffect(() => {
    const nav = navRef.current
    const chip = current && nav?.querySelector<HTMLElement>(`[data-section="${current}"]`)
    if (!nav || !chip) return
    const left = chip.offsetLeft - nav.offsetLeft
    const pad = 12
    if (
      left < nav.scrollLeft + pad ||
      left + chip.offsetWidth > nav.scrollLeft + nav.clientWidth - pad
    ) {
      nav.scrollTo({ left: left - pad, behavior: 'smooth' })
    }
  }, [current])

  if (groups.length < 2) return null

  const jump = (id: string) => {
    const section = document.getElementById(id)
    if (!section) return
    // Once scrolled, the sticky bar sits at the top: land right below its height.
    const sticky = document.querySelector<HTMLElement>('[data-sticky-top]')
    const top = section.getBoundingClientRect().top + window.scrollY - (sticky?.offsetHeight ?? 0)
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  }

  return (
    <nav
      ref={navRef}
      className="flex gap-2 overflow-x-auto overscroll-x-contain px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label={t.jumpTo}
    >
      {groups.map((g) => {
        const id = sectionId(g)
        const needed = g.entries.filter((e) => e.item.needed).length
        return (
          <Chip
            key={id}
            data-section={id}
            aria-current={id === current}
            className={cx(
              'inline-flex flex-none items-center gap-1.5 whitespace-nowrap',
              'aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-bg',
            )}
            onClick={() => jump(id)}
          >
            {g.tag?.label ?? untaggedLabel(t, groupBy)}
            {needed > 0 && (
              <CountBadge tone="needed" data-testid="jump-count">
                {needed}
              </CountBadge>
            )}
          </Chip>
        )
      })}
    </nav>
  )
}

const stickyBottom = () =>
  document.querySelector('[data-sticky-top]')?.getBoundingClientRect().bottom ?? 0

/** Id of the section at the top of the viewport (just below the sticky bar). */
function useCurrentSection(ids: string[]) {
  const [current, setCurrent] = useState(ids[0])
  const key = ids.join(' ')
  useEffect(() => {
    const list = key.split(' ')
    let frame = 0
    const update = () => {
      frame = 0
      const line = stickyBottom() + 8
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let found = list[0]
      for (const id of list) {
        const top = document.getElementById(id)?.getBoundingClientRect().top
        if (top === undefined) continue
        // At the very end, a short last section may never reach the top.
        if (top <= line || (atEnd && top < window.innerHeight)) found = id
      }
      setCurrent(found)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [key])
  return current
}
