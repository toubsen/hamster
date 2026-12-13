import { toggleNeeded } from '../data/actions'
import { useHomeGroups } from '../data/hooks'
import { ItemRow } from './ItemRow'

export function HomeView({ onEdit }: { onEdit: (itemId: string) => void }) {
  const groups = useHomeGroups()
  const neededCount = new Set(groups.flatMap((g) => g.entries.filter((e) => e.item.needed).map((e) => e.item.id))).size

  return (
    <div className="view">
      <p className="summary">{neededCount ? `${neededCount} on the list` : 'Nothing on the list'}</p>
      {groups.map((g) => (
        <section key={g.tag?.id ?? 'none'} className="group">
          <header className="group-head">
            <h2>{g.tag?.label ?? 'No location'}</h2>
          </header>
          {g.entries.length ? (
            <ul className="rows">
              {g.entries.map(({ item }) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  highlight={item.needed}
                  onTap={() => toggleNeeded(item.id)}
                  onMore={() => onEdit(item.id)}
                />
              ))}
            </ul>
          ) : (
            <p className="empty-group">No items here yet</p>
          )}
        </section>
      ))}
    </div>
  )
}
