import { useT } from '../i18n'
import type { ReactNode } from 'react'
import type { Item } from '../data/types'
import { useLongPress } from './useLongPress'
import { useFormatAmount } from '../i18n'

/** A big tappable row. Long-press or the ⋯ button opens the editor. */
export function ItemRow({
  item,
  onTap,
  onMore,
  highlight,
  showAmount,
  trailing,
}: {
  item: Item
  onTap: () => void
  onMore?: () => void
  highlight?: boolean
  /** Show the amount badge (Shop: always, Home: when needed). */
  showAmount?: boolean
  trailing?: ReactNode
}) {
  const press = useLongPress(onTap, onMore)
  const t = useT()
  const amount = useFormatAmount()(showAmount ? item : undefined)
  return (
    <li className={`row${highlight ? ' row-needed' : ''}`}>
      <button type="button" className="row-main" aria-pressed={highlight} {...press}>
        <span className="row-mark" aria-hidden="true">
          {highlight ? '●' : '○'}
        </span>
        <span className="row-name">{item.name}</span>
        {amount && <span className="amount">{amount}</span>}
        {trailing}
      </button>
      {onMore && (
        <button
          type="button"
          className="row-more icon-btn"
          aria-label={t.editItemLabel(item.name)}
          onClick={onMore}
        >
          ⋯
        </button>
      )}
    </li>
  )
}
