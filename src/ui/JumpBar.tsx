import { useHomeGroups } from '../data/hooks'
import { useT } from '../i18n'
import { sectionId } from './HomeView'
import { Chip, CountBadge } from './kit'

/**
 * Horizontal chips under the quick-add field on Home: tap a location to
 * scroll to its section. The badge counts the needed items in it.
 */
export function JumpBar() {
  const groups = useHomeGroups()
  const t = useT()
  if (groups.length < 2) return null

  const jump = (id: string) => {
    const section = document.getElementById(id)
    const sticky = document.querySelector<HTMLElement>('[data-sticky-top]')
    if (!section) return
    const top = section.getBoundingClientRect().top + window.scrollY - (sticky?.offsetHeight ?? 0)
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' })
  }

  return (
    <nav
      className="flex gap-2 overflow-x-auto overscroll-x-contain px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label={t.jumpTo}
    >
      {groups.map((g) => {
        const needed = g.entries.filter((e) => e.item.needed).length
        return (
          <Chip
            key={sectionId(g)}
            className="inline-flex flex-none items-center gap-1.5 whitespace-nowrap"
            onClick={() => jump(sectionId(g))}
          >
            {g.tag?.label ?? t.noLocation}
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
