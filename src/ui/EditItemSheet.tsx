import { useT } from '../i18n'
import { useState } from 'react'
import { AmountEditor } from './AmountEditor'
import {
  type RenameError,
  setAmount,
  deleteItem,
  renameItem,
  setItemTag,
  setNeeded,
} from '../data/actions'
import { useItemTagMap, useItems, useTagSets } from '../data/hooks'
import { Button, TextInput } from './kit'
import { Sheet, SheetActions } from './Sheet'
import { TagPicker } from './TagPicker'
import { useToast } from './Toast'

export function EditItemSheet({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const item = useItems().find((i) => i.id === itemId)
  const tagSets = useTagSets()
  const tagMap = useItemTagMap(itemId)
  const toast = useToast()
  const t = useT()
  const [name, setName] = useState(item?.name ?? '')
  const [error, setError] = useState<RenameError>()

  if (!item) return null

  const saveName = () => {
    if (name === item.name) return true
    const err = renameItem(item.id, name)
    setError(err)
    return !err
  }

  return (
    <Sheet title={t.editItem} onClose={() => saveName() && onClose()}>
      <form
        className="mb-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          saveName()
        }}
      >
        <TextInput
          aria-label={t.name}
          value={name}
          enterKeyHint="done"
          onChange={(e) => {
            setName(e.target.value)
            setError(undefined)
          }}
          onBlur={saveName}
        />
      </form>
      {error && (
        <p role="alert" className="-mt-1 mb-3 text-sm text-danger">
          {error.kind === 'empty' ? t.errEmptyName : t.errNameExists(error.name)}
        </p>
      )}

      <label className="mb-3 flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          className="size-6 accent-accent"
          checked={item.needed}
          onChange={(e) => setNeeded(item.id, e.target.checked)}
        />
        <span>{t.onShoppingList}</span>
      </label>

      <AmountEditor
        value={item.qty ? { qty: item.qty, unit: item.unit } : undefined}
        onChange={(a) => setAmount(item.id, a)}
      />

      {tagSets.map((ts) => (
        <TagPicker
          key={ts.id}
          tagSet={ts}
          value={tagMap.get(ts.id)?.tagId ?? null}
          onChange={(tagId) => setItemTag(item.id, ts.id, tagId)}
        />
      ))}

      <SheetActions>
        <Button
          variant="danger"
          onClick={() => {
            const undo = deleteItem(item.id)
            toast(t.deleted(item.name), undo)
            onClose()
          }}
        >
          {t.delete}
        </Button>
        <span className="flex-1" />
        <Button variant="primary" onClick={() => saveName() && onClose()}>
          {t.done}
        </Button>
      </SheetActions>
    </Sheet>
  )
}
