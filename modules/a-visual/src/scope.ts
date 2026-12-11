/**
 * Where Company A may change the page.
 * The toolbar host is a child of body, so rules must not use `body` or `body *`.
 * Reading mode already consumes `--iic-font-scale` as a font size, so zoom stays off that view.
 */

export const TOOLBAR_HOST_ID = 'iic-toolbar-host';
export const IMAGE_LAYER_ID = 'iic-image-layer';
export const LENS_ID = 'iic-lens';

/** Live reading plus a reading-mode copy. Never the toolbar. */
export const CONTENT_SCOPE = ':where(main, [role="main"], article, [data-iic-reading-view])';

/** Zoom target. Excludes the reading view so text is not scaled twice. */
export const ZOOM_SCOPE = ':where(main, [role="main"], article)';

const SKIP = `#${TOOLBAR_HOST_ID}, #${IMAGE_LAYER_ID}, #${LENS_ID}`;

export function isInsideTools(node: Node | null): boolean {
  const el = node instanceof Element ? node : node?.parentElement ?? null;
  return el?.closest(SKIP) != null;
}
