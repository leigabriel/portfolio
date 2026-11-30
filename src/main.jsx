import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initLiquidHover } from './lib/liquidHover'
import { removeSW } from './registerSW.js'
import './assets/index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

removeSW()
initLiquidHover()

// A deploy replaces hashed chunk files. A tab opened before it would then fail
// to fetch a page chunk and show a blank page, so reload once to pick up the new build.
window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    try {
        if (sessionStorage.getItem('chunk-reload')) return
        sessionStorage.setItem('chunk-reload', '1')
    } catch {
        return
    }
    window.location.reload()
})

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <ErrorBoundary>
            <App />
        </ErrorBoundary>
    </StrictMode>,
)
