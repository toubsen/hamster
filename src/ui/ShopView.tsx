import { useT } from '../i18n'
import { markBought } from '../data/actions'
import { useShopGroups } from '../data/hooks'
import { ItemRow } from './ItemRow'
import { Card, SectionHeader } from './kit'
import { useToast } from './Toast'

export function ShopView({ onEdit }: { onEdit: (itemId: string) => void }) {
  const groups = useShopGroups()
  const toast = useToast()
  const t = useT()

  if (!groups.length) {
    return (
      <p data-testid="shop-empty" className="mt-[25dvh] text-center text-xl text-muted">
        {t.nothingToBuy}
      </p>
    )
  }

  return (
    <div className="px-3">
      {groups.map((g) => (
        <section key={g.tag?.id ?? 'none'} className="mb-[18px]">
          <SectionHeader
            sticky
            title={g.tag?.label ?? t.otherDepartment}
            aside={<span className="text-sm text-muted">{g.entries.length}</span>}
          />
          <Card>
            {g.entries.map(({ item }) => (
              <ItemRow
                key={item.id}
                item={item}
                highlight={false}
                showAmount
                onTap={() => {
                  const undo = markBought(item.id)
                  toast(t.bought(item.name), undo)
                }}
                onMore={() => onEdit(item.id)}
              />
            ))}
          </Card>
        </section>
      ))}
    </div>
  )
}
