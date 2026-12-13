import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useItems } from './data/hooks'
import type { Tag } from './data/types'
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
import { SpotlightContext, spotlightOn, type Spotlight } from './ui/spotlight'
import { seedDatabase } from './data/init'
import { useI18n } from './i18n'

type Tab = 'home' | 'shop'

export function App({ isEmpty }: { isEmpty: boolean }) {
  const { t, lang } = useI18n()
  const [welcome, setWelcome] = useState(isEmpty)
  const [tab, setTab] = useState<Tab>('home')
  const [newItemId, setNewItemId] = useState<string | null>(null)
  const [editItemId, setEditItemId] = useState<string | null>(null)
  const [manage, setManage] = useState(false)
  const [spotlight, setSpotlight] = useState<Spotlight | null>(null)
  const show = (itemId: string) => setSpotlight(spotlightOn(itemId))
  const neededCount = useItems().filter((i) => i.needed).length
  // Tag preset by a Home section's "+" for the next new item.
  const [addTarget, setAddTarget] = useState<Tag | undefined>()
  const quickAddRef = useRef<HTMLInputElement>(null)
  const [stickyHeight, stickyRef] = useHeight()

  return (
    <ToastProvider>
      <SpotlightContext value={spotlight}>
        <div
          // Section headers stick right below the sticky bar.
          style={{ '--sticky-h': `${stickyHeight}px` } as CSSProperties}
          className="mx-auto min-h-dvh max-w-[640px] pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+88px)]"
        >
          {welcome ? (
            <WelcomeView
              onStart={(withExample) => {
                seedDatabase(lang, withExample)
                setWelcome(false)
              }}
            />
          ) : manage ? (
            <ManageView onClose={() => setManage(false)} />
          ) : (
            <>
              <TopBar title={tab === 'home' ? t.titleHome : t.titleShop} />
              <div
                ref={stickyRef}
                data-sticky-top
                data-testid="sticky-top"
                className="sticky top-0 z-10 bg-bg"
              >
                {/* Settings sit in the sticky bar so they stay reachable while scrolling. */}
                <div className="flex items-center pr-1">
                  <div className="min-w-0 flex-1">
                    <QuickAdd
                      inputRef={quickAddRef}
                      target={addTarget}
                      onTargetDone={() => setAddTarget(undefined)}
                      onCreated={setNewItemId}
                      onPicked={show}
                    />
                  </div>
                  <IconButton aria-label={t.manage} onClick={() => setManage(true)}>
                    ⚙
                  </IconButton>
                </div>
                {tab === 'home' && <JumpBar />}
              </div>
              <main>
                {tab === 'home' ? (
                  <HomeView
                    onEdit={setEditItemId}
                    onAddTo={(tag) => {
                      setAddTarget(tag ?? undefined)
                      // Focus within the tap, or mobile browsers won't open the keyboard.
                      quickAddRef.current?.focus()
                    }}
                  />
                ) : (
                  <ShopView onEdit={setEditItemId} />
                )}
              </main>
              <nav
                data-tabbar
                className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
              >
                <TabButton current={tab === 'home'} onClick={() => setTab('home')}>
                  <span aria-hidden="true">🏠</span> {t.tabHome}
                </TabButton>
                <TabButton current={tab === 'shop'} onClick={() => setTab('shop')}>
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
                setNewItemId(null)
                show(newItemId)
              }}
            />
          )}
          {editItemId && (
            <EditItemSheet
              key={editItemId}
              itemId={editItemId}
              onClose={() => setEditItemId(null)}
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

/** Live height of the element given the returned callback ref (0 while unmounted). */
function useHeight() {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [height, setHeight] = useState(0)
  useEffect(() => {
    if (!el) return undefined
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [height, setEl] as const
}
