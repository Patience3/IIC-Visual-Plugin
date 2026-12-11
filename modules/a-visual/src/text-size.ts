/**
 * Text and page size (`a.text-size`).
 * Stored `scale` is 1–2 (the same key Company A's design lab saved).
 * Zoom applies to the live reading only. Reading mode reads `--iic-font-scale` itself.
 */
import { API_VERSION, defineModule, type ModuleContext, type ModuleSettings } from '@iic/core';
import { ZOOM_SCOPE } from './scope';

export const TEXT_SIZE_ID = 'a.text-size';
const RULES = 'zoom';

export function clampScale(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) return 1;
  const stepped = Math.round(number * 10) / 10;
  return Math.min(2, Math.max(1, stepped));
}

function zoomCss(): string {
  return `${ZOOM_SCOPE} {\n  zoom: var(--iic-font-scale) !important;\n}`;
}

export function createTextSize() {
  let ctx: ModuleContext | null = null;

  function clear(): void {
    ctx?.style.removeRules(RULES);
    ctx?.style.setToken('--iic-font-scale', null);
  }

  return defineModule({
    id: TEXT_SIZE_ID,
    owner: 'A',
    apiVersion: API_VERSION,
    title: 'Text and page size',
    group: 'see',
    settings: [{ key: 'scale', type: 'number', default: 1, min: 1, max: 2, step: 0.1 }],
    controls: [{ kind: 'slider', setting: 'scale', label: 'Text and page size', unit: '×' }],

    init(context) {
      ctx = context;
    },

    apply(settings: ModuleSettings) {
      if (!ctx) return;
      const scale = clampScale(settings.scale);
      if (scale === 1) {
        clear();
        return;
      }
      ctx.style.setToken('--iic-font-scale', String(scale));
      ctx.style.addRules(RULES, zoomCss());
    },

    teardown() {
      clear();
      ctx = null;
    },
  });
}

export const textSize = createTextSize();
