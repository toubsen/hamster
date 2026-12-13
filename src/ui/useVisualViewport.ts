import { useEffect, useState } from 'react'

export interface ViewportBox {
  /** Distance of the visible area from the top of the layout viewport. */
  top: number
  /** Height of the visible area: shrinks while the on-screen keyboard is open. */
  height: number
}

const read = (): ViewportBox | null => {
  const vv = window.visualViewport
  return vv ? { top: vv.offsetTop, height: vv.height } : null
}

/**
 * The part of the page the user can actually see. Mobile browsers keep the
 * layout viewport (and `fixed` / `dvh`) at full height when the keyboard
 * opens, so overlays sized by it end up partly behind the keyboard.
 * Null where the VisualViewport API is missing.
 */
export function useVisualViewport(): ViewportBox | null {
  const [box, setBox] = useState(read)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return undefined
    const update = () =>
      setBox((b) => {
        const next = read()!
        return b && b.top === next.top && b.height === next.height ? b : next
      })
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return box
}
