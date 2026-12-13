import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { initData } from './data/init'
import './styles.css'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((e: unknown) => console.warn('SW registration failed', e))
}
// Ask the browser not to evict our IndexedDB data under storage pressure.
void navigator.storage?.persist?.()

const root = createRoot(document.getElementById('root')!)

initData().then(
  () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  (err: unknown) => {
    console.error(err)
    root.render(<p style={{ padding: 24 }}>Could not open the local database: {String(err)}</p>)
  },
)
