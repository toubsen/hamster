import { useT, type Messages } from '../i18n'
import { toggleNeeded } from '../data/actions'
import { useHomeGroups } from '../data/hooks'
import type { Group } from '../data/queries'
import type { TagSet } from '../data/types'
import { ItemRow } from './ItemRow'
import { Card, SectionHeader } from './kit'

/** DOM id of a Home section, used by the jump bar. */
export const sectionId = (g: Group) => `section-${g.tag?.id ?? 'none'}`

/** Header of the group of items without a tag in `groupBy`. */
export const untaggedLabel = (t: Messages, groupBy: TagSet | undefined) =>
  groupBy?.key === 'location' ? t.noLocation : t.otherDepartment

export function HomeView({
  groupBy,
  onEdit,
}: {
  groupBy: TagSet | undefined
  onEdit: (itemId: string) => void
}) {
  const groups = useHomeGroups(groupBy)
  const t = useT()
  const neededCount = new Set(
    groups.flatMap((g) => g.entries.filter((e) => e.item.needed).map((e) => e.item.id)),
  ).size

  return (
    <div className="px-3">
      <p className="mx-1 mt-1 mb-2 text-sm text-muted">{t.neededSummary(neededCount)}</p>
      {groups.map((g) => (
        <section key={sectionId(g)} id={sectionId(g)} className="mb-[18px]">
          <SectionHeader title={g.tag?.label ?? untaggedLabel(t, groupBy)} />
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
