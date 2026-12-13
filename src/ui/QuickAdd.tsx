import { useT } from '../i18n'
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

  const suggestions = useMemo(() => matchItems(items, text), [items, text])
  const exact = findByName(items, text)
  const trimmed = text.trim()

  function submit(name: string) {
    const result = addOrNeed(name)
    if (!result) return
    setText('')
    if (result.created) {
      inputRef.current?.blur()
      onCreated(result.item.id)
    } else {
      toast(t.addedToList(result.item.name))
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
          submit(exact?.name ?? (suggestions.length === 1 ? suggestions[0]!.name : text))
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
          <button type="button" className="icon-btn" aria-label={t.clear} onClick={() => setText('')}>
            ✕
          </button>
        )}
      </form>
      {open && (
        <ul className="suggestions" role="listbox">
          {suggestions.map((s) => (
            <li key={s.id}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => submit(s.name)}>
                <span>{s.name}</span>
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
                onClick={() => submit(text)}
              >
                {t.addNew(trimmed)}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
