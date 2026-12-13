import type { Item } from '../data/types'

/** A big tappable row with an optional ⋯ button. */
export function ItemRow({
  item,
  onTap,
  onMore,
  highlight,
  trailing,
}: {
  item: Item
  onTap: () => void
  onMore?: () => void
  highlight?: boolean
  trailing?: React.ReactNode
}) {
  return (
    <li className={`row${highlight ? ' row-needed' : ''}`}>
      <button className="row-main" onClick={onTap} aria-pressed={highlight}>
        <span className="row-mark" aria-hidden="true">
          {highlight ? '●' : '○'}
        </span>
        <span className="row-name">{item.name}</span>
        {trailing}
      </button>
      {onMore && (
        <button className="row-more icon-btn" aria-label={`Edit ${item.name}`} onClick={onMore}>
          ⋯
        </button>
      )}
    </li>
  )
}
