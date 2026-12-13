import { useRef, type ReactNode } from 'react'
import { useFormatAmount, useT } from '../i18n'
import type { Item } from '../data/types'
import { AmountBadge, IconButton, cx } from './kit'
import { useSpotlight } from './spotlight'
import { useLongPress } from './useLongPress'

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
  const ref = useRef<HTMLLIElement>(null)
  useSpotlight(ref, item.id)
  return (
    <li
      ref={ref}
      data-testid="item-row"
      data-item-id={item.id}
      className={cx(
        'flex items-stretch border-t border-line first:border-t-0',
        highlight && 'bg-needed shadow-[inset_5px_0_0_var(--color-needed-line)]',
      )}
    >
      <button
        type="button"
        data-testid="item-toggle"
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pr-3 pl-3.5 text-left select-none [-webkit-touch-callout:none] active:bg-line"
        aria-pressed={highlight}
        {...press}
      >
        <span
          className={cx(
            'w-[22px] text-center text-lg',
            highlight ? 'text-needed-line' : 'text-muted',
          )}
          aria-hidden="true"
        >
          {highlight ? '●' : '○'}
        </span>
        <span
          data-testid="item-name"
          className={cx('min-w-0 flex-1 wrap-anywhere', highlight && 'font-semibold')}
        >
          {item.name}
        </span>
        {amount && <AmountBadge>{amount}</AmountBadge>}
        {trailing}
      </button>
      {onMore && (
        <IconButton
          className="w-tap text-[1.3rem]! text-muted"
          aria-label={t.editItemLabel(item.name)}
          onClick={onMore}
        >
          ⋯
        </IconButton>
      )}
    </li>
  )
}
