import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { BrowserRouter } from "react-router";

async function enableMocking() {
  if (import.meta.env.VITE_MSW !== 'true') return
  const { setupWorker } = await import('msw/browser')
  const { handlers } = await import('./mocks/handlers')
  await setupWorker(...handlers).start({ onUnhandledFrame: 'bypass' })
}

enableMocking().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
    </StrictMode>,
  ),
)
