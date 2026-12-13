import { useT } from '../i18n'
import { useEffect, type ReactNode } from 'react'

/** Bottom sheet with a backdrop. Tapping the backdrop or Escape closes it. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const t = useT()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-layer">
      {/* Tapping outside the sheet closes it; Escape does the same for keyboards. */}
      <button
        type="button"
        className="sheet-backdrop"
        aria-label={t.close}
        tabIndex={-1}
        onClick={onClose}
      />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label={t.close} onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}
