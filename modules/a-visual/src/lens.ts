/**
 * Text lens (`a.lens`). Enlarges the paragraph under the pointer or keyboard focus.
 * The overlay is the module's own node, not part of the shared toolbar.
 */
import { API_VERSION, defineModule, type ModuleContext, type ModuleSettings } from '@iic/core';
import { eventIsInsideTools, lensTextFrom } from './lens-text';
import { LENS_ID } from './scope';

export const LENS_ID_MODULE = 'a.lens';
const RULES = 'lens';

const CSS = `
#${LENS_ID} {
  position: fixed;
  right: 16px;
  bottom: 80px;
  z-index: 2147483645;
  max-width: min(22rem, calc(100vw - 32px));
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: #111111;
  color: #faf7f2;
  font: 600 20px/1.35 system-ui, sans-serif;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
}`;

export function createLens(doc?: Document) {
  const page = (): Document => doc ?? document;
  let ctx: ModuleContext | null = null;
  let onPoint: ((event: Event) => void) | null = null;
  let onKey: ((event: KeyboardEvent) => void) | null = null;

  function node(): HTMLElement | null {
    return page().getElementById(LENS_ID);
  }

  function clearNode(): void {
    node()?.remove();
  }

  function show(text: string): void {
    const root = page();
    if (!text) {
      clearNode();
      return;
    }
    let el = node();
    if (!el) {
      el = root.createElement('p');
      el.id = LENS_ID;
      el.setAttribute('aria-live', 'off');
      (root.body ?? root.documentElement).append(el);
    }
    if (el.textContent !== text) el.textContent = text;
  }

  function detach(): void {
    const root = page();
    if (onPoint) {
      root.removeEventListener('pointerover', onPoint, true);
      root.removeEventListener('focusin', onPoint, true);
      onPoint = null;
    }
    if (onKey) {
      root.removeEventListener('keydown', onKey, true);
      onKey = null;
    }
  }

  function release(): void {
    detach();
    clearNode();
    ctx?.style.removeRules(RULES);
  }

  return defineModule({
    id: LENS_ID_MODULE,
    owner: 'A',
    apiVersion: API_VERSION,
    title: 'Text lens',
    group: 'see',
    settings: [{ key: 'enabled', type: 'boolean', default: false }],
    controls: [
      {
        kind: 'toggle',
        setting: 'enabled',
        label: 'Text lens',
        description: 'Shows the paragraph under the pointer, or the one with keyboard focus, in larger type',
      },
    ],

    init(context) {
      ctx = context;
    },

    apply(settings: ModuleSettings) {
      if (!ctx) return;
      if (settings.enabled !== true) {
        release();
        return;
      }
      ctx.style.addRules(RULES, CSS);
      if (onPoint) return;
      onPoint = (event: Event) => {
        if (eventIsInsideTools(event)) return;
        const target = event.target;
        if (!(target instanceof Element)) return;
        show(lensTextFrom(target));
      };
      onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || !node()) return;
        clearNode();
      };
      const root = page();
      root.addEventListener('pointerover', onPoint, true);
      root.addEventListener('focusin', onPoint, true);
      root.addEventListener('keydown', onKey, true);
    },

    teardown() {
      release();
      ctx = null;
    },
  });
}

export const textLens = createLens();
