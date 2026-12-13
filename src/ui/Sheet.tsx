import { useT } from '../i18n'
import { useEffect, type ReactNode } from 'react'
import { IconButton } from './kit'
import { useVisualViewport } from './useVisualViewport'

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
  const viewport = useVisualViewport()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      // Fill only the visible area, so the sheet stays above an open keyboard.
      style={viewport ? { top: viewport.top, height: viewport.height, bottom: 'auto' } : undefined}
      className="fixed inset-0 z-30 flex items-end justify-center"
    >
      {/* Tapping outside the sheet closes it; Escape does the same for keyboards. */}
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-black/40"
        aria-label={t.close}
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        className="relative flex max-h-[90%] w-full max-w-[640px] animate-sheet-in flex-col rounded-t-2xl bg-bg pb-[env(safe-area-inset-bottom)]"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center gap-2 pt-2 pr-1 pl-4">
          <h2 className="flex-1 text-lg font-bold">{title}</h2>
          <IconButton aria-label={t.close} onClick={onClose}>
            ✕
          </IconButton>
        </div>
        <div className="overflow-y-auto px-4 pt-2">{children}</div>
      </div>
    </div>
  )
}

/** Button row at the bottom of a sheet; stays in view while the content scrolls. */
export function SheetActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 mt-4 flex flex-wrap justify-end gap-2 border-t border-line bg-bg pt-3 pb-4">
      {children}
    </div>
  )
}
