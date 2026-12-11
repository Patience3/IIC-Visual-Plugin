/**
 * Contrast (`a.contrast`). Colours are forced on the reading, not on `body *`,
 * so the shared toolbar (a child of body, in shadow DOM) keeps its own colours.
 */
import { API_VERSION, defineModule, type ModuleContext, type ModuleSettings } from '@iic/core';
import { CONTENT_SCOPE } from './scope';

export const CONTRAST_ID = 'a.contrast';
const RULES = 'contrast';

export const CONTRAST_MODES = ['default', 'high', 'dark', 'inverted'] as const;
export type ContrastMode = (typeof CONTRAST_MODES)[number];

const PALETTE: Record<Exclude<ContrastMode, 'default' | 'inverted'>, { fg: string; bg: string; link: string }> = {
  high: { fg: '#111111', bg: '#ffffff', link: '#00008b' },
  dark: { fg: '#f5f5f5', bg: '#111111', link: '#ffd27a' },
};

export function contrastMode(value: unknown): ContrastMode {
  return CONTRAST_MODES.includes(value as ContrastMode) ? (value as ContrastMode) : 'default';
}

export function contrastCss(mode: ContrastMode): string {
  if (mode === 'default') return '';
  if (mode === 'inverted') {
    return `
html { background-color: #ffffff !important; }
${CONTENT_SCOPE} {
  filter: invert(1) hue-rotate(180deg) !important;
  background-color: #ffffff !important;
}
${CONTENT_SCOPE} :where(img, video, svg) {
  filter: invert(1) hue-rotate(180deg) !important;
}`;
  }
  return `
html { background-color: var(--iic-bg) !important; }
${CONTENT_SCOPE},
${CONTENT_SCOPE} :where(*) {
  background-color: var(--iic-bg) !important;
  color: var(--iic-fg) !important;
  text-shadow: none !important;
}
${CONTENT_SCOPE} :where(a) {
  color: var(--iic-link) !important;
  text-decoration: underline !important;
}
${CONTENT_SCOPE} :where(img, svg, video) {
  background-color: transparent !important;
}`;
}

export function createContrast() {
  let ctx: ModuleContext | null = null;

  function clear(): void {
    ctx?.style.removeRules(RULES);
    ctx?.style.setToken('--iic-fg', null);
    ctx?.style.setToken('--iic-bg', null);
    ctx?.style.setToken('--iic-link', null);
    ctx?.style.setToken('--iic-contrast-mode', null);
  }

  return defineModule({
    id: CONTRAST_ID,
    owner: 'A',
    apiVersion: API_VERSION,
    title: 'Contrast',
    group: 'see',
    settings: [
      {
        key: 'mode',
        type: 'enum',
        default: 'default',
        options: [
          { value: 'default', label: 'Default' },
          { value: 'high', label: 'High contrast' },
          { value: 'dark', label: 'Dark' },
          { value: 'inverted', label: 'Inverted' },
        ],
      },
    ],
    controls: [{ kind: 'select', setting: 'mode', label: 'Contrast' }],

    init(context) {
      ctx = context;
    },

    apply(settings: ModuleSettings) {
      if (!ctx) return;
      const mode = contrastMode(settings.mode);
      if (mode === 'default') {
        clear();
        return;
      }
      ctx.style.setToken('--iic-contrast-mode', mode);
      if (mode === 'inverted') {
        ctx.style.setToken('--iic-fg', null);
        ctx.style.setToken('--iic-bg', null);
        ctx.style.setToken('--iic-link', null);
      } else {
        const colours = PALETTE[mode];
        ctx.style.setToken('--iic-fg', colours.fg);
        ctx.style.setToken('--iic-bg', colours.bg);
        ctx.style.setToken('--iic-link', colours.link);
      }
      ctx.style.addRules(RULES, contrastCss(mode));
    },

    teardown() {
      clear();
      ctx = null;
    },
  });
}

export const contrast = createContrast();
