export function lensTextFrom(target: Element): string {
  const block = target.closest(
    'p, li, h1, h2, h3, h4, h5, h6, td, th, label, button, a, figcaption, blockquote',
  )
  const source = block ?? target
  return (source.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 320)
}

export function eventIsInsideTools(event: Event): boolean {
  return event.composedPath().some((node) => {
    return node instanceof HTMLElement && (node.id === 'iic-visual-host' || node.id === 'iic-image-layer')
  })
}
