import { useFormatAmount, useT } from '../i18n'
import { parseQuickAdd, type Amount } from '../data/amount'
import { useMemo, useState, type ReactNode, type RefObject } from 'react'
import { addOrNeed, setItemTag } from '../data/actions'
import { useItems } from '../data/hooks'
import { findByName, matchItems } from '../data/queries'
import type { Tag } from '../data/types'
import { AmountBadge, IconButton, cx } from './kit'
import { useToast } from './Toast'

/** Sticky input: autocomplete existing items, or create a new one. */
export function QuickAdd({
  inputRef,
  target,
  onTargetDone,
  onCreated,
  onPicked,
}: {
  inputRef: RefObject<HTMLInputElement | null>
  /** Set by a section's "+": new items get this tag (e.g. a location). */
  target?: Tag
  /** The targeted add is over (submitted, or left with an empty field). */
  onTargetDone: () => void
  onCreated: (itemId: string) => void
  /** An existing item was put on the list. */
  onPicked: (itemId: string) => void
}) {
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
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
    // Close the keyboard: it would hide the toast and the item's row.
    inputRef.current?.blur()
    onTargetDone()
    if (result.created) {
      if (target) setItemTag(result.item.id, target.tagSetId, target.id)
      onCreated(result.item.id)
    } else {
      const label = fmt(amount ?? result.item)
      toast(t.addedToList(label ? `${result.item.name} (${label})` : result.item.name))
      onPicked(result.item.id)
    }
  }

  const open = focused && trimmed.length > 0

  return (
    <div className="relative px-3 py-2">
      <form
        className="flex items-center rounded-card border-2 border-line bg-surface focus-within:border-accent"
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
          placeholder={target ? t.addToPlaceholder(target.label) : t.addPlaceholder}
          aria-label={t.addLabel}
          className="h-tap min-w-0 flex-1 bg-transparent px-3.5 text-[1.05rem] outline-none"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          // Delay so a tap on a suggestion lands before the list disappears.
          onBlur={(e) => {
            const empty = !e.target.value.trim()
            setTimeout(() => {
              setFocused(false)
              if (empty) onTargetDone()
            }, 150)
          }}
        />
        {text && (
          <IconButton aria-label={t.clear} onClick={() => setText('')}>
            ✕
          </IconButton>
        )}
      </form>
      {open && (
        <ul
          data-testid="suggestions"
          className="absolute inset-x-3 mt-1 max-h-[55dvh] overflow-y-auto rounded-card border border-line bg-surface py-1 shadow-[0_8px_24px_rgb(0_0_0/0.18)]"
        >
          {suggestions.map((s) => (
            <Suggestion key={s.id} onPick={() => submit(s.name)}>
              <span>
                {s.name}
                {amountLabel && <AmountBadge>{amountLabel}</AmountBadge>}
              </span>
              {s.needed && (
                <span className="rounded-full border border-needed-line bg-needed px-2 py-0.5 text-xs whitespace-nowrap">
                  {t.onList}
                </span>
              )}
            </Suggestion>
          ))}
          {!exact && (
            <Suggestion accent onPick={() => submit(parsed.name)}>
              <span>{target ? t.addNewTo(trimmed, target.label) : t.addNew(trimmed)}</span>
              {amountLabel && <AmountBadge>{amountLabel}</AmountBadge>}
            </Suggestion>
          )}
        </ul>
      )}
    </div>
  )
}

function Suggestion({
  onPick,
  accent,
  children,
}: {
  onPick: () => void
  accent?: boolean
  children: ReactNode
}) {
  return (
    <li>
      <button
        type="button"
        // keep focus in the input so the list stays open until the tap lands
        onMouseDown={(e) => e.preventDefault()}
        onClick={onPick}
        className={cx(
          'flex min-h-tap w-full items-center justify-between gap-2 px-4 text-left active:bg-line',
          accent && 'font-semibold text-accent',
        )}
      >
        {children}
      </button>
    </li>
  )
}
