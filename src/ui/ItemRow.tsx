import { useT } from '../i18n'
import type { ReactNode } from 'react'
import type { Item } from '../data/types'
import { useLongPress } from './useLongPress'

/** A big tappable row. Long-press or the ⋯ button opens the editor. */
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
  trailing?: ReactNode
}) {
  const press = useLongPress(onTap, onMore)
  const t = useT()
  return (
    <li className={`row${highlight ? ' row-needed' : ''}`}>
      <button className="row-main" aria-pressed={highlight} {...press}>
        <span className="row-mark" aria-hidden="true">
          {highlight ? '●' : '○'}
        </span>
        <span className="row-name">{item.name}</span>
        {trailing}
      </button>
      {onMore && (
        <button className="row-more icon-btn" aria-label={t.editItemLabel(item.name)} onClick={onMore}>
          ⋯
        </button>
      )}
    </li>
  )
}
