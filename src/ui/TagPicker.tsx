import { useT } from '../i18n'
import { useTags } from '../data/hooks'
import type { TagSet } from '../data/types'
import { Chip, ChipRow, Field } from './kit'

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
    <Field legend={tagSet.label}>
      <ChipRow>
        {tags.map((tag) => (
          <Chip
            key={tag.id}
            aria-pressed={value === tag.id}
            onClick={() => onChange(value === tag.id ? null : tag.id)}
          >
            {tag.label}
          </Chip>
        ))}
        <Chip className="text-muted" aria-pressed={value === null} onClick={() => onChange(null)}>
          {t.none}
        </Chip>
      </ChipRow>
    </Field>
  )
}
