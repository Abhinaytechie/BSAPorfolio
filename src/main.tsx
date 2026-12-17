import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('The portfolio root element is missing.')
}

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

if (window.location.pathname.startsWith('/creator')) {
  createRoot(rootElement).render(app)
} else {
  hydrateRoot(rootElement, app)
}
