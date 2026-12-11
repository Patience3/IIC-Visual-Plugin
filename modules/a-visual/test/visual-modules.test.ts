/**
 * Company A modules against the real core (registry, preferences, style service).
 * jsdom does not lay out the page, so these tests check tokens, rules and nodes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModuleRegistry, PrefsStore, StyleService, migrate, type StorageAreaLike } from '@iic/core';
import {
  clampRate,
  clampScale,
  classifyImage,
  contrastCss,
  contrastMode,
  createContrast,
  createFocusOutline,
  createImageNotes,
  createLens,
  createTextSize,
  createTts,
  imageAuthorNote,
  imageStatusLabel,
  lensTextFrom,
  splitSentences,
  textToRead,
} from '../src/index';
import type { IicModule } from '@iic/core';

function memoryArea(): StorageAreaLike {
  const data: Record<string, unknown> = {};
  return {
    get: async (key) => (key in data ? { [key]: data[key] } : {}),
    set: async (items) => void Object.assign(data, items),
    onChanged: () => () => {},
  };
}

const started: ModuleRegistry[] = [];

async function boot(modules: IicModule[]) {
  const descriptors = Object.fromEntries(modules.map((mod) => [mod.id, mod.settings]));
  const prefs = new PrefsStore(memoryArea(), descriptors);
  await prefs.load();
  const hooks = { notify: vi.fn(), announce: vi.fn() };
  const registry = new ModuleRegistry(prefs, new StyleService(document), hooks, window);
  for (const mod of modules) registry.register(mod);
  await registry.start();
  started.push(registry);
  const set = async (id: string, key: string, value: boolean | number | string) => {
    await prefs.setValue(id, key, value);
    await registry.applyOne(id);
  };
  return { prefs, registry, hooks, set };
}

beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = `
    <div id="iic-toolbar-host"><img alt="toolbar icon"></div>
    <header><p>Site banner</p></header>
    <main>
      <p id="para">The room is shared. The tools are optional.</p>
      <img alt="" id="decorative">
      <img id="missing" src="photo.png">
      <img id="described" alt="Students crossing the courtyard between the lecture halls.">
    </main>`;
  document.documentElement.removeAttribute('style');
});

afterEach(async () => {
  for (const registry of started.splice(0)) await registry.stopAll();
  vi.restoreAllMocks();
});

describe('pure helpers', () => {
  it('clamps text scale onto the 1–2 steps', () => {
    expect(clampScale(9)).toBe(2);
    expect(clampScale(0)).toBe(1);
    expect(clampScale('nope')).toBe(1);
    expect(clampScale(1.44)).toBe(1.4);
  });

  it('clamps speaking rate and rejects an unknown contrast mode', () => {
    expect(clampRate(0.01)).toBe(0.6);
    expect(clampRate(3)).toBe(1.6);
    expect(contrastMode('sepia')).toBe('default');
    expect(contrastMode('dark')).toBe('dark');
  });

  it('classifies images without inventing a description', () => {
    expect(classifyImage({ alt: null, role: null })).toBe('missing');
    expect(classifyImage({ alt: '', role: null })).toBe('decorative');
    expect(classifyImage({ alt: 'A courtyard', role: 'presentation' })).toBe('decorative');
    expect(classifyImage({ alt: 'chart.png', role: null })).toBe('weak');
    expect(classifyImage({ alt: 'image 2', role: null })).toBe('weak');
    const note = imageAuthorNote({ index: 1, status: 'missing', alt: '', caption: 'Figure 2.' });
    expect(note).toMatch(/cannot recover/i);
    expect(imageStatusLabel('missing')).toBe('No description');
  });

  it('splits sentences and caps lens text', () => {
    expect(splitSentences('   ')).toEqual([]);
    expect(splitSentences('Read this page')).toEqual(['Read this page']);
    expect(splitSentences('The room is shared. The tools are optional.')).toEqual([
      'The room is shared.',
      'The tools are optional.',
    ]);
    const long = 'word '.repeat(200);
    const clipped = lensTextFrom(Object.assign(document.createElement('p'), { textContent: long }));
    expect(clipped.length).toBeLessThanOrEqual(320);
    expect(clipped.endsWith('word')).toBe(true);
    const main = document.createElement('main');
    main.innerHTML = '<p>One.</p><p>Two.</p>';
    expect(lensTextFrom(main)).toBe('');
  });
});

describe('preferences', () => {
  it('keeps Company B settings when Company A values are loaded', () => {
    const doc = migrate(
      {
        schemaVersion: 1,
        modules: {
          'a.text-size': { scale: 1.4 },
          'a.contrast': { mode: 'sepia' },
          'b.text-spacing': { enabled: true, lineHeight: 1.8 },
        },
      },
      {
        'a.text-size': createTextSize().settings,
        'a.contrast': createContrast().settings,
        'b.text-spacing': [
          { key: 'enabled', type: 'boolean', default: false },
          { key: 'lineHeight', type: 'number', default: 1.5, min: 1, max: 2, step: 0.1 },
        ],
      },
    );
    expect(doc.modules['a.text-size']).toEqual({ scale: 1.4 });
    expect(doc.modules['a.contrast']).toEqual({ mode: 'default' });
    expect(doc.modules['b.text-spacing']).toEqual({ enabled: true, lineHeight: 1.8 });
  });
});

describe('text size and contrast', () => {
  it('zooms the reading and not the reading-mode copy', async () => {
    const mod = createTextSize();
    const { set, registry } = await boot([mod]);
    await set(mod.id, 'scale', 1.5);
    await set(mod.id, 'scale', 1.5);
    const sheet = document.querySelector('style[data-iic-style="a.text-size/zoom"]');
    expect(sheet).not.toBeNull();
    expect(document.querySelectorAll('style[data-iic-style="a.text-size/zoom"]')).toHaveLength(1);
    expect(sheet?.textContent).toContain('zoom');
    expect(sheet?.textContent).not.toContain('data-iic-reading-view');
    expect(sheet?.textContent).not.toContain('body');
    expect(document.documentElement.style.getPropertyValue('--iic-font-scale')).toBe('1.5');
    await registry.stopAll();
    expect(document.querySelector('style[data-iic-style="a.text-size/zoom"]')).toBeNull();
    expect(document.documentElement.style.getPropertyValue('--iic-font-scale')).toBe('');
  });

  it('paints contrast onto the reading and leaves the toolbar out of the rules', async () => {
    const mod = createContrast();
    const { set, registry } = await boot([mod]);
    expect(contrastCss('high')).not.toContain('body *');
    expect(contrastCss('high')).not.toContain('#iic-toolbar-host');
    expect(contrastCss('inverted')).toContain('data-iic-reading-view');
    await set(mod.id, 'mode', 'high');
    await set(mod.id, 'mode', 'high');
    const sheet = document.querySelector('style[data-iic-style="a.contrast/contrast"]');
    expect(document.querySelectorAll('style[data-iic-style="a.contrast/contrast"]')).toHaveLength(1);
    expect(sheet?.textContent).not.toContain('#iic-toolbar-host');
    expect(sheet?.textContent).not.toContain('body *');
    expect(document.documentElement.style.getPropertyValue('--iic-fg')).toBe('#111111');
    expect(document.documentElement.style.getPropertyValue('--iic-contrast-mode')).toBe('high');
    await set(mod.id, 'mode', 'inverted');
    expect(document.documentElement.style.getPropertyValue('--iic-fg')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--iic-contrast-mode')).toBe('inverted');
    await registry.stopAll();
    expect(document.querySelector('style[data-iic-style="a.contrast/contrast"]')).toBeNull();
    expect(document.documentElement.style.getPropertyValue('--iic-contrast-mode')).toBe('');
  });
});

describe('stronger focus outline', () => {
  it('uses a 4px blue ring with a white halo on the page', async () => {
    const mod = createFocusOutline();
    const { set } = await boot([mod]);
    await set(mod.id, 'enhanced', true);
    const css = document.querySelector('style[data-iic-style="a.focus/focus"]')?.textContent ?? '';
    expect(css).toContain('4px solid #1a56db');
    expect(css).toContain('0 0 0 2px #ffffff');
  });
});

describe('images, lens and read aloud', () => {
  it('marks page images, skips the toolbar, and removes the notes on teardown', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      top: 20,
      left: 20,
      right: 420,
      bottom: 220,
      width: 400,
      height: 200,
      toJSON() {
        return {};
      },
    });
    const mod = createImageNotes();
    const { set, hooks, registry } = await boot([mod]);
    await set(mod.id, 'showNotes', true);
    expect(hooks.notify).toHaveBeenCalledWith(expect.stringMatching(/1 image needs a description/), 'warning');
    expect(document.getElementById('iic-image-layer')).not.toBeNull();
    expect(document.querySelector('#missing.iic-img-missing')).not.toBeNull();
    expect(document.querySelector('#iic-toolbar-host img')?.className ?? '').not.toContain('iic-img');
    expect(document.getElementById('iic-image-layer')?.textContent).toMatch(/cannot invent/i);
    await registry.runAction(mod.id, 'next-missing');
    expect(hooks.notify).toHaveBeenCalledWith(expect.stringMatching(/better description/), 'warning');
    expect(document.activeElement).toBe(document.getElementById('missing'));
    await registry.stopAll();
    expect(document.getElementById('iic-image-layer')).toBeNull();
    expect(document.querySelector('[data-iic-index]')).toBeNull();
  });

  it('shows lens text from the page and ignores the toolbar', async () => {
    const mod = createLens();
    const { set, registry } = await boot([mod]);
    await set(mod.id, 'enabled', true);
    document.getElementById('para')!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    const lens = document.getElementById('iic-lens');
    expect(lens?.textContent).toMatch(/room is shared/);
    expect(lens?.getAttribute('aria-live')).toBe('off');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.getElementById('iic-lens')).toBeNull();
    document.getElementById('para')!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    document.querySelector('#iic-toolbar-host img')!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(document.getElementById('iic-lens')?.textContent).toMatch(/room is shared/);
    await registry.stopAll();
    expect(document.getElementById('iic-lens')).toBeNull();
  });

  it('reads the active content root, not a hidden original', async () => {
    const view = document.createElement('article');
    view.setAttribute('data-iic-reading-view', '');
    view.textContent = 'Reading view sentence.';
    document.body.append(view);
    const read = textToRead(document, () => view);
    expect(read.text).toContain('Reading view sentence.');
    expect(read.text).not.toContain('The room is shared');

    class FakeUtterance {
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: ((event: SpeechSynthesisEvent) => void) | null = null;
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null;
      constructor(public text: string) {}
    }
    const spoken: string[] = [];
    const fake = {
      cancel() {},
      pause() {},
      resume() {},
      getVoices: () => [],
      speak(utterance: FakeUtterance) {
        spoken.push(utterance.text);
        utterance.onend?.({} as SpeechSynthesisEvent);
      },
    };
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: fake });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: FakeUtterance });

    const mod = createTts();
    const { registry } = await boot([mod]);
    const opener = {
      id: 'b.view-probe',
      owner: 'B' as const,
      apiVersion: 1 as const,
      title: 'Probe',
      group: 'tools' as const,
      settings: [],
      controls: [],
      init(context: { bus: { emit(event: 'view:changed', payload: { root: Element | null }): void } }) {
        context.bus.emit('view:changed', { root: view });
      },
      apply() {},
      teardown() {},
    };
    // The probe has to be registered before start. Boot already started, so emit through a second registry path:
    // re-create with both modules.
    await registry.stopAll();
    const tts = createTts();
    const both = await boot([
      tts,
      {
        ...opener,
        init(context) {
          context.bus.emit('view:changed', { root: view });
        },
      },
    ]);
    await both.registry.runAction(tts.id, 'speak');
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(spoken.some((line) => line.includes('Reading view sentence.'))).toBe(true);
    expect(spoken.some((line) => line.includes('The room is shared'))).toBe(false);
  });
});
