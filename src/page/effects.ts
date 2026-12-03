import type { VisualSettings } from '../settings/settings'
import { clearImageMarks, collectImages, type ImageFinding } from './images'

const STYLE_ID = 'iic-page-style'
const LAYER_ID = 'iic-image-layer'
const SKIP_CLASS = 'iic-skip'

const PAGE_CSS = `
html:has(body[data-iic-contrast="high"]) { background-color: #ffffff !important; }
html:has(body[data-iic-contrast="dark"]) { background-color: #111111 !important; }
html:has(body[data-iic-contrast="inverted"]) { background-color: #ffffff !important; }
.iic-skip {
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 2147483645;
  padding: 12px 16px;
  background: #111111 !important;
  color: #ffffff !important;
  font: 700 16px/1.2 system-ui, sans-serif;
  text-decoration: none;
  border-radius: 8px;
  transform: translateY(-160%);
}
.iic-skip:focus {
  transform: none;
  outline: 3px solid #fbbf24;
  outline-offset: 3px;
}
body[data-iic-contrast="high"],
body[data-iic-contrast="high"] * {
  background-color: #ffffff !important;
  color: #111111 !important;
  text-shadow: none !important;
}
body[data-iic-contrast="high"] a {
  color: #00008b !important;
  text-decoration: underline !important;
}
body[data-iic-contrast="high"] img,
body[data-iic-contrast="high"] svg,
body[data-iic-contrast="high"] video {
  background-color: transparent !important;
}
body[data-iic-contrast="dark"],
body[data-iic-contrast="dark"] * {
  background-color: #111111 !important;
  color: #f5f5f5 !important;
  text-shadow: none !important;
}
body[data-iic-contrast="dark"] a {
  color: #ffd27a !important;
  text-decoration: underline !important;
}
body[data-iic-contrast="dark"] img,
body[data-iic-contrast="dark"] svg,
body[data-iic-contrast="dark"] video {
  background-color: transparent !important;
}
body[data-iic-contrast="inverted"] {
  filter: invert(1) hue-rotate(180deg);
  background: #ffffff !important;
}
body[data-iic-contrast="inverted"] img,
body[data-iic-contrast="inverted"] video,
body[data-iic-contrast="inverted"] svg {
  filter: invert(1) hue-rotate(180deg);
}
body[data-iic-focus="on"] :focus-visible {
  outline: 3px solid #b45309 !important;
  outline-offset: 3px !important;
}
img.iic-img-missing { outline: 3px solid #b45309; outline-offset: 4px; }
img.iic-img-weak { outline: 3px solid #a16207; outline-offset: 4px; }
img.iic-img-described { outline: 3px solid #3f6212; outline-offset: 4px; }
::highlight(iic-reading) {
  background-color: #fbbf24;
  color: #1c1917;
}
#iic-image-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483644;
}
.iic-note {
  position: fixed;
  margin: 0;
  max-width: 18rem;
  padding: 8px 10px;
  border-radius: 8px;
  background: #1c1917;
  color: #faf7f2;
  font: 600 14px/1.35 system-ui, sans-serif;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}
.iic-note strong { display: block; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; }
.iic-note span { font-weight: 500; }
`

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = PAGE_CSS
  document.documentElement.append(style)
}

function ensureSkipLink(): void {
  if (document.querySelector(`.${SKIP_CLASS}`)) return
  const main = document.querySelector('main')
  if (!(main instanceof HTMLElement)) return
  if (!main.id) {
    main.id = 'iic-main'
    main.dataset.iicAddedId = 'true'
  }
  const link = document.createElement('a')
  link.className = SKIP_CLASS
  link.href = `#${CSS.escape(main.id)}`
  link.textContent = 'Skip to main content'
  document.body.insertBefore(link, document.body.firstChild)
}

function noteCopy(finding: ImageFinding): { title: string; body: string } {
  switch (finding.status) {
    case 'missing':
      return {
        title: 'No description',
        body: 'The plugin cannot invent one. The lecturer needs to add alternative text.',
      }
    case 'weak':
      return { title: 'Weak description', body: finding.alt }
    case 'described':
      return { title: 'Description', body: finding.alt }
    case 'decorative':
      return { title: 'Decorative', body: 'Skipped by assistive technology.' }
  }
}

function positionNotes(findings: ImageFinding[]): void {
  const layer = document.getElementById(LAYER_ID)
  if (!layer) return
  layer.replaceChildren()
  for (const finding of findings) {
    if (finding.status === 'decorative') continue
    const image = document.querySelector(`[data-iic-index="${finding.index}"]`)
    if (!(image instanceof HTMLElement)) continue
    const rect = image.getBoundingClientRect()
    const visibleTop = Math.max(rect.top, 0)
    const visibleBottom = Math.min(rect.bottom, window.innerHeight)
    if (rect.width < 80 || visibleBottom - visibleTop < 96) continue
    const note = document.createElement('p')
    note.className = 'iic-note'
    const title = document.createElement('strong')
    const body = document.createElement('span')
    const copy = noteCopy(finding)
    title.textContent = copy.title
    body.textContent = copy.body
    note.append(title, body)
    const width = Math.min(260, Math.round(rect.width - 24))
    note.style.top = `${Math.round(visibleTop + 36)}px`
    note.style.left = `${Math.round(rect.right - width - 12)}px`
    note.style.width = `${width}px`
    layer.append(note)
  }
}

function markImages(findings: ImageFinding[]): void {
  for (const finding of findings) {
    const image = document.querySelector(`[data-iic-index="${finding.index}"]`)
    image?.classList.add(`iic-img-${finding.status}`)
  }
}

export function applyPage(settings: VisualSettings): ImageFinding[] {
  ensureStyle()
  ensureSkipLink()
  const body = document.body
  body.style.setProperty('zoom', settings.scale === 1 ? '' : String(settings.scale))
  if (settings.contrast === 'default') body.removeAttribute('data-iic-contrast')
  else body.setAttribute('data-iic-contrast', settings.contrast)
  if (settings.focusEnhanced) body.setAttribute('data-iic-focus', 'on')
  else body.removeAttribute('data-iic-focus')

  clearImageMarks()
  const findings = collectImages()
  if (!settings.showImageNotes) {
    document.getElementById(LAYER_ID)?.remove()
    return findings
  }
  markImages(findings)
  let layer = document.getElementById(LAYER_ID)
  if (!layer) {
    layer = document.createElement('div')
    layer.id = LAYER_ID
    layer.setAttribute('aria-hidden', 'true')
    document.documentElement.append(layer)
  }
  positionNotes(findings)
  return findings
}

export function positionImageNotes(): void {
  if (!document.getElementById(LAYER_ID)) return
  positionNotes(collectImages())
}

export function clearPage(): void {
  document.body.style.removeProperty('zoom')
  document.body.removeAttribute('data-iic-contrast')
  document.body.removeAttribute('data-iic-focus')
  document.getElementById(STYLE_ID)?.remove()
  document.getElementById(LAYER_ID)?.remove()
  document.querySelector(`.${SKIP_CLASS}`)?.remove()
  clearImageMarks()
  const main = document.querySelector('main')
  if (main instanceof HTMLElement && main.dataset.iicAddedId) {
    main.removeAttribute('id')
    delete main.dataset.iicAddedId
  }
  clearReadingHighlight()
}

type HighlightList = {
  set(name: string, value: Highlight): void
  delete(name: string): void
}

function readingHighlights(): HighlightList | undefined {
  const css = (globalThis as { CSS?: { highlights?: HighlightList } }).CSS
  return css?.highlights
}

export function clearReadingHighlight(): void {
  readingHighlights()?.delete('iic-reading')
}

export function paintReadingHighlight(range: Range): void {
  const highlights = readingHighlights()
  if (!highlights || typeof Highlight === 'undefined') return
  highlights.set('iic-reading', new Highlight(range))
}

export function highlightSentence(root: HTMLElement, sentence: string): void {
  clearReadingHighlight()
  const needle = sentence.trim().slice(0, 48)
  if (!needle) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!(node instanceof Text) || !node.data.includes(needle)) continue
    const parent = node.parentElement
    if (!parent || parent.closest('script, style, .iic-skip')) continue
    const start = node.data.indexOf(needle)
    const range = document.createRange()
    range.setStart(node, start)
    range.setEnd(node, Math.min(node.data.length, start + sentence.trim().length))
    paintReadingHighlight(range)
    return
  }
}
