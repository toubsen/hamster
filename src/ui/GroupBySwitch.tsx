import type { TagSet } from '../data/types'
import { useT } from '../i18n'
import { cx } from './kit'

/** Segmented switch: which tag set groups the Home list. */
export function GroupBySwitch({
  tagSets,
  value,
  onChange,
}: {
  tagSets: TagSet[]
  value: TagSet | undefined
  onChange: (tagSet: TagSet) => void
}) {
  const t = useT()
  if (tagSets.length < 2) return null
  // The set meant for Home (locations) first: it is the default.
  const ordered = [...tagSets].sort(
    (a, b) => Number(b.ui.groupsView === 'home') - Number(a.ui.groupsView === 'home'),
  )
  return (
    <div
      role="group"
      aria-label={t.groupBy}
      className="flex min-w-0 rounded-full border border-line bg-surface p-0.5"
    >
      {ordered.map((ts) => (
        <button
          key={ts.id}
          type="button"
          aria-pressed={ts.id === value?.id}
          onClick={() => onChange(ts)}
          className={cx(
            'min-h-11 min-w-12 truncate rounded-full px-3 text-sm text-muted',
            'aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent',
          )}
        >
          {ts.label}
        </button>
      ))}
    </div>
  )
}
