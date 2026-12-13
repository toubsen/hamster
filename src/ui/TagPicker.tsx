import { useTags } from '../data/hooks'
import type { TagSet } from '../data/types'

/** Single-select chips for one tag set, plus "None". */
export function TagPicker({
  tagSet,
  value,
  onChange,
}: {
  tagSet: TagSet
  value: string | null
  onChange: (tagId: string | null) => void
}) {
  const tags = useTags(tagSet.id)
  return (
    <fieldset className="picker">
      <legend>{tagSet.label}</legend>
      <div className="chips">
        {tags.map((t) => (
          <button
            key={t.id}
            type="button"
            className="chip"
            aria-pressed={value === t.id}
            onClick={() => onChange(value === t.id ? null : t.id)}
          >
            {t.label}
          </button>
        ))}
        <button type="button" className="chip chip-none" aria-pressed={value === null} onClick={() => onChange(null)}>
          None
        </button>
      </div>
    </fieldset>
  )
}
