/**
 * Stronger focus outline on the page (`a.focus`).
 * Does not set `--iic-focus-ring` (the toolbar owns that token).
 * The outline is on the light DOM. Shadow DOM keeps the toolbar's own focus ring.
 */
import { API_VERSION, defineModule, type ModuleContext, type ModuleSettings } from '@iic/core';

export const FOCUS_ID = 'a.focus';
const RULES = 'focus';

const CSS = `
:where(body) :focus-visible {
  outline: 4px solid #1a56db !important;
  outline-offset: 3px !important;
  box-shadow: 0 0 0 2px #ffffff !important;
}`;

export function createFocusOutline() {
  let ctx: ModuleContext | null = null;

  function clear(): void {
    ctx?.style.removeRules(RULES);
  }

  return defineModule({
    id: FOCUS_ID,
    owner: 'A',
    apiVersion: API_VERSION,
    title: 'Focus outline',
    group: 'see',
    settings: [{ key: 'enhanced', type: 'boolean', default: false }],
    controls: [
      {
        kind: 'toggle',
        setting: 'enhanced',
        label: 'Stronger focus outline',
        description: 'Makes the keyboard focus ring easier to see on the page',
      },
    ],

    init(context) {
      ctx = context;
    },

    apply(settings: ModuleSettings) {
      if (!ctx) return;
      if (settings.enhanced !== true) {
        clear();
        return;
      }
      ctx.style.addRules(RULES, CSS);
    },

    teardown() {
      clear();
      ctx = null;
    },
  });
}

export const focusOutline = createFocusOutline();
