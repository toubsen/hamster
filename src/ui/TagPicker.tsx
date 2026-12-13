import { useT } from '../i18n'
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
  const t = useT()
  return (
    <fieldset className="picker">
      <legend>{tagSet.label}</legend>
      <div className="chips">
        {tags.map((tag) => (
          <button
            key={tag.id}
            type="button"
            className="chip"
            aria-pressed={value === tag.id}
            onClick={() => onChange(value === tag.id ? null : tag.id)}
          >
            {tag.label}
          </button>
        ))}
        <button
          type="button"
          className="chip chip-none"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
        >
          {t.none}
        </button>
      </div>
    </fieldset>
  )
}
