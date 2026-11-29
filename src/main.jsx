import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { removeSW } from './registerSW.js'
import './assets/index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

removeSW()

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <ErrorBoundary>
            <App />
        </ErrorBoundary>
    </StrictMode>,
)
