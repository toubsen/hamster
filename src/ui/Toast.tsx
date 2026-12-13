import { useT } from '../i18n'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

interface ToastState {
  id: number
  message: string
  undo?: () => void
}

type Show = (message: string, undo?: () => void) => void

const ToastContext = createContext<Show>(() => {})

export const useToast = () => useContext(ToastContext)

const DURATION = 5000

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useT()
  const [toast, setToast] = useState<ToastState | null>(null)
  const nextId = useRef(0)

  const show = useCallback<Show>((message, undo) => {
    setToast({ id: ++nextId.current, message, undo })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), DURATION)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div
          key={toast.id}
          aria-live="polite"
          data-toast
          className="fixed inset-x-3 bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+12px)] z-40 mx-auto flex min-h-14 max-w-[616px] animate-toast-in items-center gap-2 rounded-card bg-toast py-1 pr-1 pl-4 text-white shadow-[0_8px_24px_rgb(0_0_0/0.3)]"
        >
          <span data-testid="toast" className="min-w-0 flex-1">
            {toast.message}
          </span>
          {toast.undo && (
            <button
              type="button"
              className="min-h-12 rounded-lg px-4 font-bold text-toast-action uppercase"
              onClick={() => {
                toast.undo?.()
                setToast(null)
              }}
            >
              {t.undo}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  )
}
