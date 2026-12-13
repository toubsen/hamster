import { useMemo, useState } from 'react'
import { deleteItem, moveItemInTag, renameItem, setItemTag, setNeeded } from '../data/actions'
import { useHomeGroups, useItemTagMap, useItems, useTagSets } from '../data/hooks'
import { Sheet } from './Sheet'
import { TagPicker } from './TagPicker'
import { useToast } from './Toast'

export function EditItemSheet({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const item = useItems().find((i) => i.id === itemId)
  const tagSets = useTagSets()
  const tagMap = useItemTagMap(itemId)
  const homeGroups = useHomeGroups()
  const toast = useToast()
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState<string>()

  const location = tagSets.find((s) => s.key === 'location')
  const locationLink = location ? tagMap.get(location.id) : undefined
  const placement = useMemo(() => {
    if (!locationLink) return undefined
    const g = homeGroups.find((x) => x.tag?.id === locationLink.tagId)
    if (!g) return undefined
    const index = g.entries.findIndex((e) => e.item.id === itemId)
    return { label: g.tag!.label, index, count: g.entries.length }
  }, [homeGroups, locationLink, itemId])

  if (!item) return null

  const saveName = () => {
    if (name === item.name) return true
    const err = renameItem(item.id, name)
    setError(err)
    return !err
  }

  return (
    <Sheet title="Edit item" onClose={() => saveName() && onClose()}>
      <form
        className="field"
        onSubmit={(e) => {
          e.preventDefault()
          saveName()
        }}
      >
        <input
          aria-label="Name"
          value={name}
          enterKeyHint="done"
          onChange={(e) => {
            setName(e.target.value)
            setError(undefined)
          }}
          onBlur={saveName}
        />
      </form>
      {error && <p className="error">{error}</p>}

      <label className="switch-row">
        <input type="checkbox" checked={item.needed} onChange={(e) => setNeeded(item.id, e.target.checked)} />
        <span>On the shopping list</span>
      </label>

      {tagSets.map((ts) => (
        <TagPicker
          key={ts.id}
          tagSet={ts}
          value={tagMap.get(ts.id)?.tagId ?? null}
          onChange={(tagId) => setItemTag(item.id, ts.id, tagId)}
        />
      ))}

      {placement && locationLink && (
        <div className="move">
          <span>
            Position {placement.index + 1} of {placement.count} in {placement.label}
          </span>
          <button
            className="icon-btn"
            aria-label="Move up"
            disabled={placement.index <= 0}
            onClick={() => moveItemInTag(item.id, locationLink.tagId, -1)}
          >
            ▲
          </button>
          <button
            className="icon-btn"
            aria-label="Move down"
            disabled={placement.index >= placement.count - 1}
            onClick={() => moveItemInTag(item.id, locationLink.tagId, 1)}
          >
            ▼
          </button>
        </div>
      )}

      <div className="sheet-actions">
        <button
          className="btn btn-danger"
          onClick={() => {
            const undo = deleteItem(item.id)
            toast(`Deleted ${item.name}`, undo)
            onClose()
          }}
        >
          Delete
        </button>
        <span className="spacer" />
        <button className="btn btn-primary" onClick={() => saveName() && onClose()}>
          Done
        </button>
      </div>
    </Sheet>
  )
}
