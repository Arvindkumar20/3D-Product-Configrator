import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { initStore } from './core/store'
import { canopy } from './products/canopy'
import './styles.css'
initStore(canopy)
createRoot(document.getElementById('root')!).render(<App />)
