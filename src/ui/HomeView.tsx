import { useT } from '../i18n'
import { toggleNeeded } from '../data/actions'
import { useHomeGroups } from '../data/hooks'
import type { Group } from '../data/queries'
import { ItemRow } from './ItemRow'

/** DOM id of a Home section, used by the jump bar. */
export const sectionId = (g: Group) => `section-${g.tag?.id ?? 'none'}`

export function HomeView({ onEdit }: { onEdit: (itemId: string) => void }) {
  const groups = useHomeGroups()
  const t = useT()
  const neededCount = new Set(
    groups.flatMap((g) => g.entries.filter((e) => e.item.needed).map((e) => e.item.id)),
  ).size

  return (
    <div className="view">
      <p className="summary">{t.neededSummary(neededCount)}</p>
      {groups.map((g) => (
        <section key={sectionId(g)} id={sectionId(g)} className="group">
          <header className="group-head">
            <h2>{g.tag?.label ?? t.noLocation}</h2>
          </header>
          {g.entries.length ? (
            <ul className="rows">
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
            </ul>
          ) : (
            <p className="empty-group">{t.emptyGroup}</p>
          )}
        </section>
      ))}
    </div>
  )
}
