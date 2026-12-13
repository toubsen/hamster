import { useT } from '../i18n'
import { toggleNeeded } from '../data/actions'
import { useHomeGroups } from '../data/hooks'
import type { Group } from '../data/queries'
import type { Tag } from '../data/types'
import { ItemRow } from './ItemRow'
import { Card, IconButton, SectionHeader } from './kit'

/** DOM id of a Home section, used by the jump bar. */
export const sectionId = (g: Group) => `section-${g.tag?.id ?? 'none'}`

export function HomeView({
  onEdit,
  onAddTo,
}: {
  onEdit: (itemId: string) => void
  /** "+" on a section: add an item there (null = the no-location group). */
  onAddTo: (tag: Tag | null) => void
}) {
  const groups = useHomeGroups()
  const t = useT()
  const neededCount = new Set(
    groups.flatMap((g) => g.entries.filter((e) => e.item.needed).map((e) => e.item.id)),
  ).size

  return (
    <div className="px-3">
      <p className="mx-1 mt-1 mb-2 text-sm text-muted">{t.neededSummary(neededCount)}</p>
      {groups.map((g) => (
        <section key={sectionId(g)} id={sectionId(g)} className="mb-[18px]">
          <SectionHeader
            sticky
            title={g.tag?.label ?? t.noLocation}
            aside={
              <IconButton
                className="text-[1.5rem]! text-accent"
                aria-label={t.addToLabel(g.tag?.label ?? t.noLocation)}
                onClick={() => onAddTo(g.tag)}
              >
                +
              </IconButton>
            }
          />
          {g.entries.length ? (
            <Card>
              {g.entries.map(({ item }) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  highlight={item.needed}
                  showAmount={item.needed}
                  onTap={() => toggleNeeded(item.id)}
                  onMore={() => onEdit(item.id)}
                />
              ))}
            </Card>
          ) : (
            <p className="mx-1 text-sm text-muted">{t.emptyGroup}</p>
          )}
        </section>
      ))}
    </div>
  )
}
