import { useFormatAmount, useT } from '../i18n'
import { parseQuickAdd, type Amount } from '../data/amount'
import { useMemo, useRef, useState } from 'react'
import { addOrNeed } from '../data/actions'
import { useItems } from '../data/hooks'
import { findByName, matchItems } from '../data/queries'
import { useToast } from './Toast'

/** Sticky input: autocomplete existing items, or create a new one. */
export function QuickAdd({ onCreated }: { onCreated: (itemId: string) => void }) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const items = useItems()
  const toast = useToast()
  const t = useT()

  const fmt = useFormatAmount()

  // "2 Milch" / "Mehl 1 kg" -> name + amount. A full existing name wins
  // (so an item called "Müllbeutel 35 l" is not read as 35 litres).
  const parsed = useMemo(
    () => (findByName(items, text) ? { name: text.trim() } : parseQuickAdd(text)),
    [items, text],
  )
  const amount: Amount | undefined = parsed.amount
  const amountLabel = fmt(amount)
  const suggestions = useMemo(() => matchItems(items, parsed.name), [items, parsed.name])
  const exact = findByName(items, parsed.name)
  const trimmed = parsed.name

  function submit(name: string) {
    const result = addOrNeed(name, amount)
    if (!result) return
    setText('')
    if (result.created) {
      inputRef.current?.blur()
      onCreated(result.item.id)
    } else {
      const label = fmt(amount ?? result.item)
      toast(t.addedToList(label ? `${result.item.name} (${label})` : result.item.name))
      inputRef.current?.focus()
    }
  }

  const open = focused && trimmed.length > 0

  return (
    <div className="quickadd">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          // Enter picks an exact match, else the single suggestion, else creates.
          submit(exact?.name ?? (suggestions.length === 1 ? suggestions[0]!.name : parsed.name))
        }}
      >
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          enterKeyHint="done"
          autoComplete="off"
          autoCapitalize="sentences"
          placeholder={t.addPlaceholder}
          aria-label={t.addLabel}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          // Delay so a tap on a suggestion lands before the list disappears.
          onBlur={() => setTimeout(() => setFocused(false), 150)}
        />
        {text && (
          <button
            type="button"
            className="icon-btn"
            aria-label={t.clear}
            onClick={() => setText('')}
          >
            ✕
          </button>
        )}
      </form>
      {open && (
        <ul className="suggestions">
          {suggestions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => submit(s.name)}
              >
                <span>
                  {s.name}
                  {amountLabel && <span className="amount">{amountLabel}</span>}
                </span>
                {s.needed && <span className="badge">{t.onList}</span>}
              </button>
            </li>
          ))}
          {!exact && (
            <li>
              <button
                type="button"
                className="suggest-new"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => submit(parsed.name)}
              >
                {t.addNew(trimmed)}
                {amountLabel && <span className="amount">{amountLabel}</span>}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
