// @vitest-environment node
/** Importing the package must not need a DOM. The service worker may read descriptors only. */
import { describe, expect, it } from 'vitest';

describe('importing Company A modules without a DOM', () => {
  it('does not throw and exposes the descriptors', async () => {
    expect(typeof (globalThis as { document?: unknown }).document).toBe('undefined');
    const mod = await import('../src/index');
    expect(mod.textSize.id).toBe('a.text-size');
    expect(mod.contrast.id).toBe('a.contrast');
    expect(mod.tts.group).toBe('reading');
    expect(mod.textSize.settings.length).toBeGreaterThan(0);
  });
});
