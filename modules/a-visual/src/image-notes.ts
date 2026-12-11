/**
 * Image descriptions (`a.images`).
 * Reports missing or weak alternative text. It does not invent a description.
 */
import { API_VERSION, defineModule, type ModuleContext, type ModuleSettings } from '@iic/core';
import { clearImageMarks, collectImages, focusImage, type ImageFinding } from './images';
import { CONTENT_SCOPE, IMAGE_LAYER_ID } from './scope';

export const IMAGES_ID = 'a.images';
const RULES = 'images';

const CSS = `
${CONTENT_SCOPE} img.iic-img-missing { outline: 3px solid #b45309 !important; outline-offset: 4px !important; }
${CONTENT_SCOPE} img.iic-img-weak { outline: 3px solid #a16207 !important; outline-offset: 4px !important; }
${CONTENT_SCOPE} img.iic-img-described { outline: 3px solid #3f6212 !important; outline-offset: 4px !important; }
#${IMAGE_LAYER_ID} {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483644;
}
#${IMAGE_LAYER_ID} .iic-note {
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
#${IMAGE_LAYER_ID} .iic-note strong {
  display: block;
  font-size: 12px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
`;

function noteCopy(finding: ImageFinding): { title: string; body: string } {
  switch (finding.status) {
    case 'missing':
      return {
        title: 'No description',
        body: 'The plugin cannot invent one. The author needs to add alternative text.',
      };
    case 'weak':
      return { title: 'Weak description', body: finding.alt || 'The author should replace this placeholder.' };
    case 'described':
      return { title: 'Description', body: finding.alt };
    case 'decorative':
      return { title: 'Decorative', body: 'Skipped by assistive technology.' };
  }
}

export function createImageNotes(doc?: Document) {
  const page = (): Document => doc ?? document;
  let ctx: ModuleContext | null = null;
  let unsub: (() => void) | null = null;
  let onScroll: (() => void) | null = null;
  let findings: ImageFinding[] = [];
  let cursor = -1;

  function layer(): HTMLElement | null {
    return page().getElementById(IMAGE_LAYER_ID);
  }

  function removeLayer(): void {
    layer()?.remove();
  }

  function detachScroll(): void {
    if (!onScroll) return;
    page().defaultView?.removeEventListener('scroll', onScroll);
    page().defaultView?.removeEventListener('resize', onScroll);
    onScroll = null;
  }

  function scan(): ImageFinding[] {
    const root = ctx?.detect.contentRoot() ?? page().body;
    if (!root) return [];
    clearImageMarks(root);
    return collectImages(root);
  }

  function mark(list: ImageFinding[]): void {
    const root = page();
    for (const finding of list) {
      const image = root.querySelector(`[data-iic-index="${finding.index}"]`);
      image?.classList.add(`iic-img-${finding.status}`);
    }
  }

  function position(list: ImageFinding[]): void {
    const root = page();
    const host = layer();
    if (!host) return;
    host.replaceChildren();
    const view = root.defaultView;
    const height = view?.innerHeight ?? 0;
    for (const finding of list) {
      if (finding.status === 'decorative') continue;
      const image = root.querySelector(`[data-iic-index="${finding.index}"]`);
      if (!(image instanceof HTMLElement) || typeof image.getBoundingClientRect !== 'function') continue;
      const rect = image.getBoundingClientRect();
      const visibleTop = Math.max(rect.top, 0);
      const visibleBottom = Math.min(rect.bottom, height);
      if (rect.width < 80 || visibleBottom - visibleTop < 96) continue;
      const note = root.createElement('p');
      note.className = 'iic-note';
      const title = root.createElement('strong');
      const body = root.createElement('span');
      const copy = noteCopy(finding);
      title.textContent = copy.title;
      body.textContent = copy.body;
      note.append(title, body);
      const width = Math.min(260, Math.round(rect.width - 24));
      note.style.top = `${Math.round(visibleTop + 36)}px`;
      note.style.left = `${Math.round(rect.right - width - 12)}px`;
      note.style.width = `${width}px`;
      host.append(note);
    }
  }

  function ensureLayer(): void {
    const root = page();
    if (layer()) return;
    const host = root.createElement('div');
    host.id = IMAGE_LAYER_ID;
    host.setAttribute('aria-hidden', 'true');
    (root.body ?? root.documentElement).append(host);
  }

  function show(list: ImageFinding[]): void {
    const c = ctx;
    if (!c) return;
    c.style.addRules(RULES, CSS);
    ensureLayer();
    mark(list);
    position(list);
    if (!onScroll) {
      onScroll = () => position(findings);
      const view = page().defaultView;
      view?.addEventListener('scroll', onScroll, { passive: true });
      view?.addEventListener('resize', onScroll);
    }
  }

  function hide(): void {
    const root = ctx?.detect.contentRoot() ?? page().body;
    if (root) clearImageMarks(root);
    clearImageMarks(page());
    detachScroll();
    removeLayer();
    ctx?.style.removeRules(RULES);
    findings = [];
  }

  function applySettings(settings: ModuleSettings): void {
    if (!ctx) return;
    if (settings.showNotes !== true) {
      hide();
      return;
    }
    findings = scan();
    show(findings);
    const problems = findings.filter((item) => item.status === 'missing' || item.status === 'weak');
    if (problems.length > 0) {
      const noun = problems.length === 1 ? 'image needs' : 'images need';
      ctx.notify(`${problems.length} ${noun} a description from the author.`, 'warning');
    }
  }

  return defineModule({
    id: IMAGES_ID,
    owner: 'A',
    apiVersion: API_VERSION,
    title: 'Image descriptions',
    group: 'see',
    settings: [{ key: 'showNotes', type: 'boolean', default: false }],
    controls: [
      {
        kind: 'toggle',
        setting: 'showNotes',
        label: 'Image descriptions',
        description: 'Outlines images and shows the description the page already has. Missing ones are reported, not invented.',
      },
      { kind: 'action', id: 'next-missing', label: 'Show next image that needs a description' },
    ],

    init(context) {
      ctx = context;
      unsub = context.bus.on('view:changed', () => {
        if (ctx) applySettings(ctx.prefs.get());
      });
    },

    apply(settings) {
      applySettings(settings);
    },

    onAction(id) {
      if (id !== 'next-missing' || !ctx) return;
      const list = findings.length > 0 ? findings : scan();
      findings = list;
      const problems = list.filter((item) => item.status === 'missing' || item.status === 'weak');
      if (problems.length === 0) {
        ctx.notify('Every image on this page has a description, or is marked decorative.', 'info');
        return;
      }
      cursor = (cursor + 1) % problems.length;
      const problem = problems[cursor];
      if (!problem) return;
      focusImage(page(), problem.index);
      const noun = problems.length === 1 ? 'image needs' : 'images need';
      ctx.notify(`${problems.length} ${noun} a better description from the author.`, 'warning');
    },

    teardown() {
      hide();
      unsub?.();
      unsub = null;
      cursor = -1;
      ctx = null;
    },
  });
}

export const imageNotes = createImageNotes();
