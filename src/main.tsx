import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { DemoPage } from './demo/DemoPage'
import { mountToolbar } from './toolbar/mount'

function Lab() {
  useEffect(() => mountToolbar({ defaultOpen: false, persist: 'local' }), [])
  return <DemoPage />
}

const root = document.getElementById('root')
if (root) createRoot(root).render(<Lab />)
