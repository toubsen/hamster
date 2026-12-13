import type { ReactNode } from 'react'
import { IconButton, cx } from './kit'

/** Screen title row; with onBack it shows a ← button first. */
export function TopBar({
  title,
  sub,
  onBack,
  backLabel,
  children,
}: {
  title: ReactNode
  sub?: ReactNode
  onBack?: () => void
  backLabel?: string
  children?: ReactNode
}) {
  return (
    <header
      className={cx(
        'flex min-h-tap items-center gap-2 pt-2.5 pr-2 pb-1',
        onBack ? 'pl-1' : 'justify-between pl-4',
      )}
    >
      {onBack && (
        <IconButton aria-label={backLabel ?? ''} onClick={onBack}>
          ←
        </IconButton>
      )}
      <div className={cx('flex flex-col', onBack && 'flex-1')}>
        <h1 className="text-xl font-bold">{title}</h1>
        {sub && <span className="text-sm text-muted">{sub}</span>}
      </div>
      {children}
    </header>
  )
}
