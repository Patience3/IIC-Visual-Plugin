import { createRoot, type Root } from 'react-dom/client'
import toolbarCss from './toolbar.css?inline'
import { clearPage } from '../page/effects'
import { SessionProvider } from '../session/Session'
import { Toolbar } from './Toolbar'

const HOST_ID = 'iic-visual-host'

export function mountToolbar(options: {
  defaultOpen: boolean
  persist: 'local' | 'extension'
}): () => void {
  const existing = document.getElementById(HOST_ID)
  if (existing) {
    existing.dispatchEvent(new CustomEvent('iic-toggle'))
    return () => {}
  }

  const host = document.createElement('div')
  host.id = HOST_ID
  host.style.setProperty('all', 'initial')
  host.style.setProperty('position', 'fixed')
  host.style.setProperty('inset', '0')
  host.style.setProperty('z-index', '2147483646')
  host.style.setProperty('pointer-events', 'none')
  host.style.setProperty('color', '#faf7f2')
  host.style.setProperty('font-family', 'system-ui, sans-serif')

  const shadow = host.attachShadow({ mode: 'open' })
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(toolbarCss)
  shadow.adoptedStyleSheets = [sheet]
  const mountPoint = document.createElement('div')
  shadow.append(mountPoint)
  document.documentElement.append(host)

  const root: Root = createRoot(mountPoint)
  root.render(
    <SessionProvider persist={options.persist}>
      <Toolbar defaultOpen={options.defaultOpen} />
    </SessionProvider>,
  )

  return () => {
    root.unmount()
    host.remove()
    clearPage()
  }
}
