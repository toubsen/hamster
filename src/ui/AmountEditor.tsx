import { useState } from 'react'
import { UNIT_KEYS, changeUnit, stepAmount, type Amount } from '../data/amount'
import type { UnitKey } from '../data/types'
import { useI18n } from '../i18n'

/** − [qty] + plus unit chips. Emits undefined for "no amount". */
export function AmountEditor({
  value,
  onChange,
}: {
  value: Amount | undefined
  onChange: (a: Amount | undefined) => void
}) {
  const { t, lang } = useI18n()
  // Text being typed; null when not editing, so the field follows `value`.
  const [draft, setDraft] = useState<string | null>(null)
  const shown = value
    ? new Intl.NumberFormat(lang, { maximumFractionDigits: 3, useGrouping: false }).format(
        value.qty,
      )
    : ''

  const commit = (raw: string) => {
    setDraft(null)
    const n = Number(raw.replace(',', '.'))
    if (!raw.trim() || !(n > 0)) onChange(undefined)
    else onChange({ qty: n, unit: value?.unit })
  }
  const setUnit = (unit: UnitKey | undefined) => onChange(changeUnit(value, unit))

  return (
    <fieldset className="picker">
      <legend>{t.amount}</legend>
      <div className="stepper">
        <button
          type="button"
          className="icon-btn"
          aria-label={t.less}
          disabled={!value}
          onClick={() => onChange(stepAmount(value, -1))}
        >
          −
        </button>
        <input
          className="text-input qty-input"
          inputMode="decimal"
          enterKeyHint="done"
          aria-label={t.amount}
          placeholder="–"
          value={draft ?? shown}
          onFocus={() => setDraft(shown)}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <button
          type="button"
          className="icon-btn"
          aria-label={t.more}
          onClick={() => onChange(stepAmount(value, 1))}
        >
          +
        </button>
        {value && (
          <button type="button" className="btn btn-small" onClick={() => onChange(undefined)}>
            {t.clearAmount}
          </button>
        )}
      </div>
      <div className="chips">
        <button
          type="button"
          className="chip"
          aria-pressed={!!value && !value.unit}
          onClick={() => setUnit(undefined)}
        >
          {t.pieces}
        </button>
        {UNIT_KEYS.map((u) => (
          <button
            key={u}
            type="button"
            className="chip"
            aria-pressed={value?.unit === u}
            onClick={() => setUnit(u)}
          >
            {t.units[u]}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
