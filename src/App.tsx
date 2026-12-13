import { useState } from 'react'
import { HomeView } from './ui/HomeView'
import { NewItemSheet } from './ui/NewItemSheet'
import { QuickAdd } from './ui/QuickAdd'
import { ShopView } from './ui/ShopView'
import { ToastProvider } from './ui/Toast'
import { useItems } from './data/hooks'

type Tab = 'home' | 'shop'

export function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [newItemId, setNewItemId] = useState<string | null>(null)
  const edit = (_itemId: string) => {}
  const neededCount = useItems().filter((i) => i.needed).length

  return (
    <ToastProvider>
      <div className="app">
        <header className="topbar">
          <h1>{tab === 'home' ? 'At home' : 'Shopping'}</h1>
        </header>
        <QuickAdd onCreated={setNewItemId} />
        <main>{tab === 'home' ? <HomeView onEdit={edit} /> : <ShopView onEdit={edit} />}</main>
        <nav className="tabbar">
          <button aria-current={tab === 'home' ? 'page' : undefined} onClick={() => setTab('home')}>
            <span aria-hidden="true">🏠</span> Home
          </button>
          <button aria-current={tab === 'shop' ? 'page' : undefined} onClick={() => setTab('shop')}>
            <span aria-hidden="true">🛒</span> Shop
            {neededCount > 0 && <span className="tab-count">{neededCount}</span>}
          </button>
        </nav>
        {newItemId && <NewItemSheet itemId={newItemId} onClose={() => setNewItemId(null)} />}
      </div>
    </ToastProvider>
  )
}
