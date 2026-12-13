import { useState } from 'react'
import { useItems } from './data/hooks'
import { CheckView } from './ui/CheckView'
import { EditItemSheet } from './ui/EditItemSheet'
import { HomeView } from './ui/HomeView'
import { ManageView } from './ui/ManageView'
import { NewItemSheet } from './ui/NewItemSheet'
import { QuickAdd } from './ui/QuickAdd'
import { ShopView } from './ui/ShopView'
import { ToastProvider } from './ui/Toast'
import { WelcomeView } from './ui/WelcomeView'
import { seedDatabase } from './data/init'
import { useI18n } from './i18n'

type Tab = 'home' | 'shop'

export function App({ isEmpty }: { isEmpty: boolean }) {
  const { t, lang } = useI18n()
  const [welcome, setWelcome] = useState(isEmpty)
  const [tab, setTab] = useState<Tab>('home')
  const [newItemId, setNewItemId] = useState<string | null>(null)
  const [editItemId, setEditItemId] = useState<string | null>(null)
  const [checkTagId, setCheckTagId] = useState<string | null>(null)
  const [manage, setManage] = useState(false)
  const neededCount = useItems().filter((i) => i.needed).length

  return (
    <ToastProvider>
      <div className="app">
        {welcome ? (
          <WelcomeView
            onStart={(withExample) => {
              seedDatabase(lang, withExample)
              setWelcome(false)
            }}
          />
        ) : checkTagId ? (
          <CheckView tagId={checkTagId} onDone={() => setCheckTagId(null)} />
        ) : manage ? (
          <ManageView onClose={() => setManage(false)} />
        ) : (
          <>
            <header className="topbar">
              <h1>{tab === 'home' ? t.titleHome : t.titleShop}</h1>
              <button
                type="button"
                className="icon-btn"
                aria-label={t.manage}
                onClick={() => setManage(true)}
              >
                ⚙
              </button>
            </header>
            <QuickAdd onCreated={setNewItemId} />
            <main>
              {tab === 'home' ? (
                <HomeView onEdit={setEditItemId} onCheck={setCheckTagId} />
              ) : (
                <ShopView onEdit={setEditItemId} />
              )}
            </main>
            <nav className="tabbar">
              <button
                type="button"
                aria-current={tab === 'home' ? 'page' : undefined}
                onClick={() => setTab('home')}
              >
                <span aria-hidden="true">🏠</span> {t.tabHome}
              </button>
              <button
                type="button"
                aria-current={tab === 'shop' ? 'page' : undefined}
                onClick={() => setTab('shop')}
              >
                <span aria-hidden="true">🛒</span> {t.tabShop}
                {neededCount > 0 && <span className="tab-count">{neededCount}</span>}
              </button>
            </nav>
          </>
        )}
        {newItemId && <NewItemSheet itemId={newItemId} onClose={() => setNewItemId(null)} />}
        {editItemId && (
          <EditItemSheet key={editItemId} itemId={editItemId} onClose={() => setEditItemId(null)} />
        )}
      </div>
    </ToastProvider>
  )
}
