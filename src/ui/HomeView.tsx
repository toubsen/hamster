import { useT, type Messages } from '../i18n'
import { clearNeeded, toggleNeeded } from '../data/actions'
import { useHomeGroups } from '../data/hooks'
import type { Group, GroupEntry, SubgroupMode } from '../data/queries'
import type { TagSet } from '../data/types'
import { ItemRow } from './ItemRow'
import { Button, Card, SectionHeader } from './kit'
import { useToast } from './Toast'

/** DOM id of a Home section, used by the jump bar. */
export const sectionId = (g: Group) => `section-${g.tag?.id ?? 'none'}`

/** Header of the group of items without a tag in `groupBy`. */
export const untaggedLabel = (t: Messages, groupBy: TagSet | undefined) =>
  groupBy?.key === 'location' ? t.noLocation : t.otherDepartment

export function HomeView({
  groupBy,
  subgroupMode,
  subgroupBy,
  onEdit,
}: {
  groupBy: TagSet | undefined
  subgroupMode: SubgroupMode
  subgroupBy: TagSet | undefined
  onEdit: (itemId: string) => void
}) {
  const groups = useHomeGroups(groupBy, { mode: subgroupMode, by: subgroupBy })
  const t = useT()
  const toast = useToast()
  const neededCount = new Set(
    groups.flatMap((g) => g.entries.filter((e) => e.item.needed).map((e) => e.item.id)),
  ).size

  const rows = (entries: GroupEntry[]) =>
    entries.map(({ item }) => (
      <ItemRow
        key={item.id}
        item={item}
        highlight={item.needed}
        showAmount={item.needed}
        onTap={() => toggleNeeded(item.id)}
        onMore={() => onEdit(item.id)}
      />
    ))

  return (
    <div className="px-3">
      <div className="mx-1 mt-1 mb-2 flex min-h-12 items-center justify-between gap-2">
        <p className="text-sm text-muted">{t.neededSummary(neededCount)}</p>
        {neededCount > 0 && (
          <Button
            onClick={() => {
              const { count, undo } = clearNeeded()
              toast(t.clearedList(count), undo)
            }}
          >
            {t.clearList}
          </Button>
        )}
      </div>
      {groups.map((g) => (
        <section key={sectionId(g)} id={sectionId(g)} className="mb-[18px]">
          <SectionHeader title={g.tag?.label ?? untaggedLabel(t, groupBy)} />
          {g.entries.length ? (
            <Card>
              {g.subgroups
                ? g.subgroups.map((sg) => [
                    <li
                      key={`sub-${sg.key}`}
                      className="border-t border-line bg-bg px-3.5 pt-2.5 pb-1 first:border-t-0"
                    >
                      <h3 className="text-xs font-bold tracking-[0.04em] text-muted uppercase">
                        {sg.label ?? untaggedLabel(t, subgroupBy)}
                      </h3>
                    </li>,
                    ...rows(sg.entries),
                  ])
                : rows(g.entries)}
            </Card>
          ) : (
            <p className="mx-1 text-sm text-muted">{t.emptyGroup}</p>
          )}
        </section>
      ))}
    </div>
  )
}
