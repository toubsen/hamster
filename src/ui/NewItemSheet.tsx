import { useT } from '../i18n'
import { setItemTag } from '../data/actions'
import { useItemTagMap, useItems, useTagSets } from '../data/hooks'
import { Button } from './kit'
import { Sheet, SheetActions } from './Sheet'
import { TagPicker } from './TagPicker'

/** Shown after quick-adding a brand-new item: pick department + location (optional). */
export function NewItemSheet({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const item = useItems().find((i) => i.id === itemId)
  const tagSets = useTagSets().filter((s) => s.key === 'department' || s.key === 'location')
  const current = useItemTagMap(itemId)
  const t = useT()
  if (!item) return null

  return (
    <Sheet title={t.whereDoesItGo(item.name)} onClose={onClose}>
      {tagSets.map((ts) => (
        <TagPicker
          key={ts.id}
          tagSet={ts}
          value={current.get(ts.id)?.tagId ?? null}
          onChange={(tagId) => setItemTag(itemId, ts.id, tagId)}
        />
      ))}
      <SheetActions>
        <Button variant="primary" onClick={onClose}>
          {t.done}
        </Button>
      </SheetActions>
    </Sheet>
  )
}
