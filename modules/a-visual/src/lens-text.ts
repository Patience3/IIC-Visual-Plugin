import { isInsideTools } from './scope';

const BLOCK = 'p, li, h1, h2, h3, h4, h5, h6, td, th, label, button, a, figcaption, blockquote';

export function lensTextFrom(target: Element): string {
  const block = target.closest(BLOCK);
  // A gap between paragraphs hits the parent. Do not glue those blocks into one string.
  if (!block) return target.querySelector(BLOCK) ? '' : clip(target.textContent ?? '');
  return clip(block.textContent ?? '');
}

function clip(raw: string): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (text.length <= 320) return text;
  const cut = text.slice(0, 320);
  const space = cut.lastIndexOf(' ');
  return (space > 200 ? cut.slice(0, space) : cut).trim();
}

export function eventIsInsideTools(event: Event): boolean {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
  if (path.some((node) => isInsideTools(node instanceof Node ? node : null))) return true;
  const target = event.target;
  return isInsideTools(target instanceof Node ? target : null);
}
