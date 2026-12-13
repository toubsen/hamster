import { markBought } from '../data/actions'
import { useShopGroups } from '../data/hooks'
import { ItemRow } from './ItemRow'
import { useToast } from './Toast'

export function ShopView({ onEdit }: { onEdit: (itemId: string) => void }) {
  const groups = useShopGroups()
  const toast = useToast()

  if (!groups.length) {
    return (
      <div className="view">
        <p className="empty-view">Nothing to buy 🎉</p>
      </div>
    )
  }

  return (
    <div className="view">
      {groups.map((g) => (
        <section key={g.tag?.id ?? 'none'} className="group">
          <header className="group-head">
            <h2>{g.tag?.label ?? 'Other'}</h2>
            <span className="count">{g.entries.length}</span>
          </header>
          <ul className="rows">
            {g.entries.map(({ item }) => (
              <ItemRow
                key={item.id}
                item={item}
                highlight={false}
                onTap={() => {
                  const undo = markBought(item.id)
                  toast(`Bought ${item.name}`, undo)
                }}
                onMore={() => onEdit(item.id)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
