import { useT } from '../i18n'
import { toggleNeeded } from '../data/actions'
import { useHomeGroups } from '../data/hooks'
import type { Group } from '../data/queries'
import { ItemRow } from './ItemRow'
import { Card, SectionHeader } from './kit'

/** DOM id of a Home section, used by the jump bar. */
export const sectionId = (g: Group) => `section-${g.tag?.id ?? 'none'}`

export function HomeView({ onEdit }: { onEdit: (itemId: string) => void }) {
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
          <SectionHeader title={g.tag?.label ?? t.noLocation} />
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
