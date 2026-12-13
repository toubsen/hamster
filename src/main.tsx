import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { initData } from './data/init'
import './styles.css'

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
