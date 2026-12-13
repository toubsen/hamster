import { useState, type ReactNode } from 'react'
import { useItems } from './data/hooks'
import { EditItemSheet } from './ui/EditItemSheet'
import { HomeView } from './ui/HomeView'
import { JumpBar } from './ui/JumpBar'
import { ManageView } from './ui/ManageView'
import { NewItemSheet } from './ui/NewItemSheet'
import { QuickAdd } from './ui/QuickAdd'
import { ShopView } from './ui/ShopView'
import { ToastProvider } from './ui/Toast'
import { WelcomeView } from './ui/WelcomeView'
import { CountBadge, IconButton } from './ui/kit'
import { TopBar } from './ui/TopBar'
import { GroupBySwitch } from './ui/GroupBySwitch'
import { resetHomeGrouping, useHomeGrouping } from './ui/useHomeGrouping'
import { DeleteAllSheet } from './ui/DeleteAllSheet'
import { useNavigation } from './ui/navigation'
import { SpotlightContext, spotlightOn, type Spotlight } from './ui/spotlight'
import { seedDatabase } from './data/init'
import { useI18n } from './i18n'

export function App({ isEmpty }: { isEmpty: boolean }) {
  const { t, lang } = useI18n()
  const [welcome, setWelcome] = useState(isEmpty)
  const { view, open, close, reset } = useNavigation()
  const { tab, manage, editItemId, newItemId, deleteAll } = view
  const openEdit = (id: string) => open({ editItemId: id })
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null)
  const show = (itemId: string) => setSpotlight(spotlightOn(itemId))
  const neededCount = useItems().filter((i) => i.needed).length
  const home = useHomeGrouping()

  return (
    <ToastProvider>
      <SpotlightContext value={spotlight}>
        <div className="mx-auto min-h-dvh max-w-[640px] pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+88px)]">
          {welcome ? (
            <WelcomeView
              onStart={(withExample) => {
                seedDatabase(lang, withExample)
                setWelcome(false)
              }}
            />
          ) : manage ? (
            <ManageView
              onClose={() => close({ manage: false })}
              onDeleteAll={() => open({ deleteAll: true })}
            />
          ) : (
            <>
              <TopBar title={tab === 'home' ? t.titleHome : t.titleShop}>
                {tab === 'home' && (
                  <GroupBySwitch
                    tagSets={home.tagSets}
                    value={home.groupBy}
                    onChange={home.setGroupBy}
                  />
                )}
              </TopBar>
              <div data-sticky-top data-testid="sticky-top" className="sticky top-0 z-10 bg-bg">
                {/* Settings sit in the sticky bar so they stay reachable while scrolling. */}
                <div className="flex items-center pr-1">
                  <div className="min-w-0 flex-1">
                    <QuickAdd onCreated={(id) => open({ newItemId: id })} onPicked={show} />
                  </div>
                  <IconButton aria-label={t.manage} onClick={() => open({ manage: true })}>
                    ⚙
                  </IconButton>
                </div>
                {tab === 'home' && <JumpBar groupBy={home.groupBy} />}
              </div>
              <main>
                {tab === 'home' ? (
                  <HomeView
                    groupBy={home.groupBy}
                    subgroupMode={home.subgroupMode}
                    subgroupBy={home.subgroupBy}
                    onEdit={openEdit}
                  />
                ) : (
                  <ShopView onEdit={openEdit} />
                )}
              </main>
              <nav
                data-tabbar
                className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
              >
                <TabButton
                  current={tab === 'home'}
                  onClick={() => tab === 'shop' && close({ tab: 'home' })}
                >
                  <span aria-hidden="true">🏠</span> {t.tabHome}
                </TabButton>
                <TabButton
                  current={tab === 'shop'}
                  onClick={() => tab === 'home' && open({ tab: 'shop' })}
                >
                  <span aria-hidden="true">🛒</span> {t.tabShop}
                  {neededCount > 0 && (
                    <CountBadge data-testid="shop-count">{neededCount}</CountBadge>
                  )}
                </TabButton>
              </nav>
            </>
          )}
          {newItemId && (
            <NewItemSheet
              itemId={newItemId}
              onClose={() => {
                close({ newItemId: null })
                show(newItemId)
              }}
            />
          )}
          {deleteAll && (
            <DeleteAllSheet
              onClose={() => close({ deleteAll: false })}
              onDeleted={() => {
                resetHomeGrouping()
                reset()
                setWelcome(true)
              }}
            />
          )}
          {editItemId && (
            <EditItemSheet
              key={editItemId}
              itemId={editItemId}
              onClose={() => close({ editItemId: null })}
            />
          )}
        </div>
      </SpotlightContext>
    </ToastProvider>
  )
}

function TabButton({
  current,
  onClick,
  children,
}: {
  current: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className="flex h-tabbar max-w-80 flex-1 items-center justify-center gap-2 font-semibold text-muted aria-[current=page]:text-accent aria-[current=page]:shadow-[inset_0_3px_0_var(--color-accent)]"
    >
      {children}
    </button>
  )
}
