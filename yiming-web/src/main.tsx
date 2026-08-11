import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import YimingApp from './App'
import './index.css'

const registerOfflineShell = () => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  }, { once: true })
}

const mountNode = document.querySelector<HTMLElement>('#root')
if (!mountNode) throw new Error('Yiming mount node #root is missing')

registerOfflineShell()
createRoot(mountNode).render(
  <StrictMode>
    <YimingApp />
  </StrictMode>,
)
