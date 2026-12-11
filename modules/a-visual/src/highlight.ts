type HighlightList = {
  set(name: string, value: Highlight): void;
  delete(name: string): void;
};

function readingHighlights(): HighlightList | undefined {
  const css = (globalThis as { CSS?: { highlights?: HighlightList } }).CSS;
  return css?.highlights;
}

export function clearReadingHighlight(): void {
  readingHighlights()?.delete('iic-reading');
}

export function paintReadingHighlight(range: Range): void {
  const highlights = readingHighlights();
  if (!highlights || typeof Highlight === 'undefined') return;
  highlights.set('iic-reading', new Highlight(range));
}

/** Highlight the first text node in `root` that contains the start of `sentence`. */
export function highlightSentence(root: HTMLElement, sentence: string): void {
  clearReadingHighlight();
  const needle = sentence.trim().slice(0, 48);
  if (!needle) return;
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!(node instanceof Text) || !node.data.includes(needle)) continue;
    const parent = node.parentElement;
    if (!parent || parent.closest('script, style, #iic-toolbar-host')) continue;
    const start = node.data.indexOf(needle);
    const range = doc.createRange();
    range.setStart(node, start);
    range.setEnd(node, Math.min(node.data.length, start + sentence.trim().length));
    paintReadingHighlight(range);
    return;
  }
}
