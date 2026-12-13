import { useState } from 'react'
import { completeCheck } from '../data/actions'
import { useHomeGroups, useLocationChecks } from '../data/hooks'
import { lastCheckedLabel } from '../data/queries'
import { useToast } from './Toast'

/**
 * Walk through one location and toggle what is missing.
 * Items already on the list start toggled on.
 */
export function CheckView({ tagId, onDone }: { tagId: string; onDone: () => void }) {
  const group = useHomeGroups().find((g) => g.tag?.id === tagId)
  const check = useLocationChecks().get(tagId)
  const toast = useToast()
  const [missing, setMissing] = useState<Set<string>>(
    () => new Set(group?.entries.filter((e) => e.item.needed).map((e) => e.item.id)),
  )

  if (!group?.tag) return null
  const label = group.tag.label

  const toggle = (id: string) =>
    setMissing((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const finish = () => {
    const added = group.entries.filter((e) => missing.has(e.item.id) && !e.item.needed).length
    const undo = completeCheck(tagId, missing)
    toast(`${label} checked${added ? ` · ${added} added` : ''}`, undo)
    onDone()
  }

  return (
    <div className="check">
      <header className="topbar">
        <button className="icon-btn" aria-label="Cancel" onClick={onDone}>
          ←
        </button>
        <div className="check-title">
          <h1>{label}</h1>
          <span className="group-sub">{lastCheckedLabel(check?.lastChecked)}</span>
        </div>
      </header>
      <p className="hint">Tap everything that is missing or running low.</p>
      {group.entries.length ? (
        <ul className="check-list">
          {group.entries.map(({ item }) => {
            const on = missing.has(item.id)
            return (
              <li key={item.id}>
                <button className="check-toggle" aria-pressed={on} onClick={() => toggle(item.id)}>
                  <span className="check-box" aria-hidden="true">
                    {on ? '✓' : ''}
                  </span>
                  <span className="row-name">{item.name}</span>
                  {on && <span className="check-state">missing</span>}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="empty-view">No items in {label}</p>
      )}
      <div className="check-footer">
        <button className="btn" onClick={onDone}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={finish}>
          Done{missing.size ? ` (${missing.size} missing)` : ''}
        </button>
      </div>
    </div>
  )
}
