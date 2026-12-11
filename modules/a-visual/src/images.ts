import { IMAGE_LAYER_ID, LENS_ID, TOOLBAR_HOST_ID } from './scope';

export type ImageStatus = 'described' | 'missing' | 'decorative' | 'weak';

export type ImageFinding = {
  index: number;
  status: ImageStatus;
  alt: string;
  caption: string;
};

const WEAK_ALT =
  /^(image|img|photo|picture|graphic|screenshot)(\s*\d+)?$|\.(png|jpe?g|gif|webp|svg|avif)$/i;

const SKIP = `#${TOOLBAR_HOST_ID}, #${IMAGE_LAYER_ID}, #${LENS_ID}`;

export function classifyImage(input: { alt: string | null; role: string | null }): ImageStatus {
  const role = input.role?.toLowerCase() ?? '';
  if (role === 'presentation' || role === 'none') return 'decorative';
  if (input.alt === null) return 'missing';
  const alt = input.alt.trim();
  if (alt === '') return 'decorative';
  if (WEAK_ALT.test(alt)) return 'weak';
  return 'described';
}

export function imageStatusLabel(status: ImageStatus): string {
  switch (status) {
    case 'described':
      return 'Has a description';
    case 'missing':
      return 'No description';
    case 'weak':
      return 'Weak description';
    case 'decorative':
      return 'Marked decorative';
  }
}

export function imageAuthorNote(finding: ImageFinding): string {
  switch (finding.status) {
    case 'missing':
      return finding.caption
        ? 'A caption is visible, but the image has no alternative text. The plugin cannot recover what the picture shows. The author needs to add it.'
        : 'This image has no alternative text. The plugin cannot invent a description. The author needs to add one.';
    case 'weak':
      return `The alternative text is “${finding.alt}”, which looks like a filename or a placeholder. The author should describe the content.`;
    case 'described':
      return finding.alt;
    case 'decorative':
      return 'Marked as decorative, so assistive technology is expected to skip it.';
  }
}

/** Scan images under `root`. Skips the toolbar, the lens and the note layer. */
export function collectImages(root: ParentNode): ImageFinding[] {
  const findings: ImageFinding[] = [];
  const images = root.querySelectorAll('img');
  let index = 0;
  images.forEach((node) => {
    if (!(node instanceof HTMLImageElement)) return;
    if (node.closest(SKIP)) return;
    const alt = node.getAttribute('alt');
    const status = classifyImage({ alt, role: node.getAttribute('role') });
    const caption =
      node.closest('figure')?.querySelector('figcaption')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    node.dataset.iicIndex = String(index);
    findings.push({
      index,
      status,
      alt: alt?.trim() ?? '',
      caption,
    });
    index += 1;
  });
  return findings;
}

export function clearImageMarks(root: ParentNode): void {
  root.querySelectorAll('img').forEach((image) => {
    image.classList.remove('iic-img-missing', 'iic-img-weak', 'iic-img-described', 'iic-img-decorative');
    delete image.dataset.iicIndex;
    if (image.dataset.iicTabindex === 'added') {
      image.removeAttribute('tabindex');
      delete image.dataset.iicTabindex;
    }
  });
}

export function focusImage(doc: Document, index: number): void {
  const image = doc.querySelector(`[data-iic-index="${index}"]`);
  if (!(image instanceof HTMLElement)) return;
  if (!image.hasAttribute('tabindex')) {
    image.setAttribute('tabindex', '-1');
    image.dataset.iicTabindex = 'added';
  }
  if (typeof image.scrollIntoView === 'function') image.scrollIntoView({ block: 'center', inline: 'nearest' });
  image.focus();
}
