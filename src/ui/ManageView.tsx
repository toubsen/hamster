import { useRef, useState } from 'react'
import { addTag, deleteTag, exportJson, importJson, moveTag, renameTag } from '../data/actions'
import { useItems, useTagSets, useTags } from '../data/hooks'
import type { Tag, TagSet } from '../data/types'
import { useToast } from './Toast'

export function ManageView({ onClose }: { onClose: () => void }) {
  const tagSets = useTagSets()
  return (
    <div className="manage">
      <header className="topbar">
        <button className="icon-btn" aria-label="Back" onClick={onClose}>
          ←
        </button>
        <h1 className="grow">Manage</h1>
      </header>
      <div className="view">
        {tagSets.map((ts) => (
          <TagSetSection key={ts.id} tagSet={ts} />
        ))}
        <DataSection />
        <p className="version">Hamster v{__APP_VERSION__}</p>
      </div>
    </div>
  )
}

function TagSetSection({ tagSet }: { tagSet: TagSet }) {
  const tags = useTags(tagSet.id)
  const toast = useToast()
  const [label, setLabel] = useState('')
  const hint =
    tagSet.ui.groupsView === 'shopping'
      ? 'Order = your walking route through the store.'
      : tagSet.ui.groupsView === 'home'
        ? 'Groups the Home and Check views.'
        : undefined

  return (
    <section className="group">
      <header className="group-head">
        <div className="group-title">
          <h2>{tagSet.label}s</h2>
          {hint && <span className="group-sub">{hint}</span>}
        </div>
      </header>
      <ul className="rows">
        {tags.map((t, i) => (
          <TagRow
            // remount when the label changes elsewhere (e.g. import, undo)
            key={`${t.id}:${t.label}`}
            tag={t}
            first={i === 0}
            last={i === tags.length - 1}
            onDelete={() => toast(`Deleted ${t.label}`, deleteTag(t.id))}
          />
        ))}
        <li className="row">
          <form
            className="tag-add"
            onSubmit={(e) => {
              e.preventDefault()
              if (addTag(tagSet.id, label)) setLabel('')
            }}
          >
            <input
              className="text-input"
              placeholder={`New ${tagSet.label.toLowerCase()}…`}
              aria-label={`New ${tagSet.label.toLowerCase()}`}
              value={label}
              enterKeyHint="done"
              onChange={(e) => setLabel(e.target.value)}
            />
            <button className="btn" disabled={!label.trim()}>
              Add
            </button>
          </form>
        </li>
      </ul>
    </section>
  )
}

function TagRow({
  tag,
  first,
  last,
  onDelete,
}: {
  tag: Tag
  first: boolean
  last: boolean
  onDelete: () => void
}) {
  const [label, setLabel] = useState(tag.label)
  const save = () => {
    if (label.trim() && label !== tag.label) renameTag(tag.id, label)
    else setLabel(tag.label)
  }
  return (
    <li className="row tag-row">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <input
          className="tag-input"
          aria-label={`Rename ${tag.label}`}
          value={label}
          enterKeyHint="done"
          onChange={(e) => setLabel(e.target.value)}
          onBlur={save}
        />
      </form>
      <button className="icon-btn" aria-label={`Move ${tag.label} up`} disabled={first} onClick={() => moveTag(tag.id, -1)}>
        ▲
      </button>
      <button className="icon-btn" aria-label={`Move ${tag.label} down`} disabled={last} onClick={() => moveTag(tag.id, 1)}>
        ▼
      </button>
      <button className="icon-btn danger" aria-label={`Delete ${tag.label}`} onClick={onDelete}>
        🗑
      </button>
    </li>
  )
}

function DataSection() {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const itemCount = useItems().length

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hamster-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const doImport = async (file: File) => {
    try {
      const undo = await importJson(await file.text())
      toast('Imported backup', undo)
    } catch (e) {
      toast(`Import failed: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <section className="group">
      <header className="group-head">
        <div className="group-title">
          <h2>Data</h2>
          <span className="group-sub">{itemCount} items, stored on this device only</span>
        </div>
      </header>
      <div className="data-actions">
        <button className="btn" onClick={doExport}>
          Export JSON
        </button>
        <button className="btn" onClick={() => fileRef.current?.click()}>
          Import JSON…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void doImport(file)
          }}
        />
      </div>
      <p className="group-sub data-note">Import replaces everything (you can undo right after).</p>
    </section>
  )
}
