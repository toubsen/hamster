import { useT } from '../i18n'
import { useState } from 'react'
import { completeCheck } from '../data/actions'
import { useHomeGroups, useLocationChecks } from '../data/hooks'
import { daysSince } from '../data/queries'
import { useToast } from './Toast'

/**
 * Walk through one location and toggle what is missing.
 * Items already on the list start toggled on.
 */
export function CheckView({ tagId, onDone }: { tagId: string; onDone: () => void }) {
  const group = useHomeGroups().find((g) => g.tag?.id === tagId)
  const check = useLocationChecks().get(tagId)
  const toast = useToast()
  const t = useT()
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
    toast(t.checked(label, added), undo)
    onDone()
  }

  return (
    <div className="check">
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label={t.cancel} onClick={onDone}>
          ←
        </button>
        <div className="check-title">
          <h1>{label}</h1>
          <span className="group-sub">{t.lastChecked(daysSince(check?.lastChecked))}</span>
        </div>
      </header>
      <p className="hint">{t.checkHint}</p>
      {group.entries.length ? (
        <ul className="check-list">
          {group.entries.map(({ item }) => {
            const on = missing.has(item.id)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="check-toggle"
                  aria-pressed={on}
                  onClick={() => toggle(item.id)}
                >
                  <span className="check-box" aria-hidden="true">
                    {on ? '✓' : ''}
                  </span>
                  <span className="row-name">{item.name}</span>
                  {on && <span className="check-state">{t.missing}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="empty-view">{t.noItemsIn(label)}</p>
      )}
      <div className="check-footer">
        <button type="button" className="btn" onClick={onDone}>
          {t.cancel}
        </button>
        <button type="button" className="btn btn-primary" onClick={finish}>
          {t.checkDone(missing.size)}
        </button>
      </div>
    </div>
  )
}
