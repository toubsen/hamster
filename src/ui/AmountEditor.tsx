import { useState } from 'react'
import { UNIT_KEYS, changeUnit, stepAmount, type Amount } from '../data/amount'
import type { UnitKey } from '../data/types'
import { useI18n } from '../i18n'
import { Button, Chip, ChipRow, Field, IconButton, TextInput } from './kit'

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
    <Field legend={t.amount}>
      <div className="mb-2.5 flex items-center gap-1.5">
        <IconButton
          className="border border-line bg-surface text-[1.4rem]!"
          aria-label={t.less}
          disabled={!value}
          onClick={() => onChange(stepAmount(value, -1))}
        >
          −
        </IconButton>
        <TextInput
          className="flex-[0_0_88px]! text-center text-lg"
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
        <IconButton
          className="border border-line bg-surface text-[1.4rem]!"
          aria-label={t.more}
          onClick={() => onChange(stepAmount(value, 1))}
        >
          +
        </IconButton>
        {value && (
          <Button size="sm" onClick={() => onChange(undefined)}>
            {t.clearAmount}
          </Button>
        )}
      </div>
      <ChipRow>
        <Chip aria-pressed={!!value && !value.unit} onClick={() => setUnit(undefined)}>
          {t.pieces}
        </Chip>
        {UNIT_KEYS.map((u) => (
          <Chip key={u} aria-pressed={value?.unit === u} onClick={() => setUnit(u)}>
            {t.units[u]}
          </Chip>
        ))}
      </ChipRow>
    </Field>
  )
}
