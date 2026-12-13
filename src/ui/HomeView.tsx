import { useT } from '../i18n'
import { toggleNeeded } from '../data/actions'
import { useHomeGroups, useLocationChecks } from '../data/hooks'
import { daysSince } from '../data/queries'
import { ItemRow } from './ItemRow'

export function HomeView({
  onEdit,
  onCheck,
}: {
  onEdit: (itemId: string) => void
  onCheck: (locationTagId: string) => void
}) {
  const groups = useHomeGroups()
  const checks = useLocationChecks()
  const t = useT()
  const neededCount = new Set(
    groups.flatMap((g) => g.entries.filter((e) => e.item.needed).map((e) => e.item.id)),
  ).size

  return (
    <div className="view">
      <p className="summary">{t.neededSummary(neededCount)}</p>
      {groups.map((g) => (
        <section key={g.tag?.id ?? 'none'} className="group">
          <header className="group-head">
            <div className="group-title">
              <h2>{g.tag?.label ?? t.noLocation}</h2>
              {g.tag && (
                <span className="group-sub">
                  {t.lastChecked(daysSince(checks.get(g.tag.id)?.lastChecked))}
                </span>
              )}
            </div>
            {g.tag && g.entries.length > 0 && (
              <button type="button" className="btn btn-small" onClick={() => onCheck(g.tag!.id)}>
                {t.check}
              </button>
            )}
          </header>
          {g.entries.length ? (
            <ul className="rows">
              {g.entries.map(({ item }) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  highlight={item.needed}
                  showAmount={item.needed}
                  onTap={() => toggleNeeded(item.id)}
                  onMore={() => onEdit(item.id)}
                />
              ))}
            </ul>
          ) : (
            <p className="empty-group">{t.emptyGroup}</p>
          )}
        </section>
      ))}
    </div>
  )
}
