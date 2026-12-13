/**
 * Minimal i18n: typed message objects (no library). Add a language by adding
 * a `Messages` object and a seed file, then registering both below / in seed.ts.
 * The UI language is a per-device preference (localStorage), not synced data.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { de } from './de'
import { en, type Messages } from './en'
import type { UnitKey } from '../data/types'

export const LANGS = { en, de } as const
export type Lang = keyof typeof LANGS
export const LANG_CODES = Object.keys(LANGS) as Lang[]
export type { Messages }

const STORAGE_KEY = 'hamster.lang'

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && v in LANGS
}

/** Saved choice, else the browser language if supported, else English. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    // storage unavailable
  }
  const browser = (globalThis.navigator?.language ?? 'en').slice(0, 2).toLowerCase()
  return isLang(browser) ? browser : 'en'
}

interface I18n {
  lang: Lang
  t: Messages
  setLang: (lang: Lang) => void
}

const I18nContext = createContext<I18n>({ lang: 'en', t: en, setLang: () => {} })

export function I18nProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => initial ?? initialLang())
  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      // ignore
    }
  }, [])
  const value = useMemo(() => ({ lang, t: LANGS[lang], setLang }), [lang, setLang])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export const useI18n = () => useContext(I18nContext)
/** Shorthand: the current message object. */
export const useT = () => useContext(I18nContext).t

/** "2×", "500 g", "1,5 l" – localized. */
export function formatAmount(
  lang: Lang,
  t: Messages,
  amount: { qty?: number; unit?: UnitKey } | undefined,
): string | undefined {
  if (!amount?.qty) return undefined
  const n = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(amount.qty)
  return amount.unit ? `${n} ${t.units[amount.unit]}` : `${n}×`
}

export function useFormatAmount() {
  const { lang, t } = useContext(I18nContext)
  return useCallback(
    (a: { qty?: number; unit?: UnitKey } | undefined) => formatAmount(lang, t, a),
    [lang, t],
  )
}
