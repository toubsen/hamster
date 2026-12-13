import { useRef } from 'react'

const DELAY = 500
const MOVE_TOLERANCE = 10

/**
 * Tap vs. long-press on one element. Returns props to spread on a button.
 * A long press calls `onLongPress` and swallows the click that follows it.
 */
export function useLongPress(onTap: () => void, onLongPress?: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const cancel = () => {
    clearTimeout(timer.current)
    timer.current = undefined
    start.current = null
  }

  if (!onLongPress) return { onClick: onTap }

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return
      fired.current = false
      start.current = { x: e.clientX, y: e.clientY }
      timer.current = setTimeout(() => {
        fired.current = true
        cancel()
        navigator.vibrate?.(20)
        onLongPress()
      }, DELAY)
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > MOVE_TOLERANCE) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (fired.current) {
        fired.current = false
        return
      }
      onTap()
    },
  }
}
