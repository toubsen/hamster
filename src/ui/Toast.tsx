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
        <div className="toast" aria-live="polite" key={toast.id}>
          <span className="toast-msg">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              className="toast-undo"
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
