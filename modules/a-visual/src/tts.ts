/**
 * Read aloud (`a.tts`). Speaks the current reading (`contentRoot`) or a text selection.
 * The voice list stays "Device default" unless the browser has already published voices
 * at the moment this module is created. Later voice changes are a known limitation.
 */
import { API_VERSION, defineModule, type ModuleContext, type ModuleSettings } from '@iic/core';
import { clearReadingHighlight, highlightSentence } from './highlight';
import { isInsideTools } from './scope';
import { splitSentences } from './sentences';

export const TTS_ID = 'a.tts';
const RULES = 'speech';

const HIGHLIGHT_CSS = `
::highlight(iic-reading) {
  background-color: #fbbf24;
  color: #1c1917;
}`;

export function clampRate(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) return 1;
  const stepped = Math.round(number * 10) / 10;
  return Math.min(1.6, Math.max(0.6, stepped));
}

function deviceVoices(): { value: string; label: string }[] {
  const options = [{ value: '', label: 'Device default' }];
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  if (!synth || typeof synth.getVoices !== 'function') return options;
  for (const voice of synth.getVoices()) {
    if (!voice.voiceURI || options.some((option) => option.value === voice.voiceURI)) continue;
    options.push({ value: voice.voiceURI, label: voice.name || voice.voiceURI });
  }
  return options;
}

export function textToRead(
  doc: Document,
  contentRoot: () => Element | null,
): { root: HTMLElement | null; text: string } {
  const selection = doc.defaultView?.getSelection?.();
  const selected = selection?.toString().replace(/\s+/g, ' ').trim() ?? '';
  const anchor = selection?.anchorNode ?? null;
  const anchorElement = anchor instanceof Element ? anchor : anchor?.parentElement ?? null;
  const insideTools = anchorElement?.getRootNode() instanceof ShadowRoot || isInsideTools(anchorElement);
  if (selected && selection && !selection.isCollapsed && !insideTools) {
    const root = anchorElement?.closest('main, article, [data-iic-reading-view], body');
    return { root: root instanceof HTMLElement ? root : doc.body, text: selected };
  }
  const main = contentRoot();
  if (!(main instanceof HTMLElement)) return { root: null, text: '' };
  const text = main.innerText || main.textContent || '';
  return { root: main, text };
}

type SpeechStatus = 'idle' | 'speaking' | 'paused';

export function createTts(doc?: Document) {
  const page = (): Document => doc ?? document;
  let ctx: ModuleContext | null = null;
  let unsub: (() => void) | null = null;
  let stopped = true;
  let generation = 0;
  let status: SpeechStatus = 'idle';

  function synth(): SpeechSynthesis | null {
    const view = page().defaultView;
    if (!view || !('speechSynthesis' in view) || typeof view.SpeechSynthesisUtterance === 'undefined') return null;
    return view.speechSynthesis;
  }

  function stopSpeech(): void {
    generation += 1;
    stopped = true;
    status = 'idle';
    synth()?.cancel();
    clearReadingHighlight();
    ctx?.style.removeRules(RULES);
  }

  function settings(): ModuleSettings {
    return ctx?.prefs.get() ?? {};
  }

  function speak(): void {
    const c = ctx;
    const speech = synth();
    if (!c || !speech) {
      c?.notify('Read aloud is not available in this browser.', 'warning');
      return;
    }
    const { root, text } = textToRead(page(), () => c.detect.contentRoot());
    const sentences = splitSentences(text);
    if (!root || sentences.length === 0) {
      c.notify('There is no main content to read. Select some text, then try again.', 'info');
      return;
    }
    const turn = ++generation;
    stopped = true;
    speech.cancel();
    clearReadingHighlight();
    page().defaultView?.setTimeout(() => {
      if (generation !== turn || !ctx) return;
      stopped = false;
      ctx.style.addRules(RULES, HIGHLIGHT_CSS);
      let index = 0;
      const speakNext = () => {
        if (stopped || generation !== turn || !ctx) return;
        if (index >= sentences.length) {
          clearReadingHighlight();
          status = 'idle';
          ctx.announce('Finished reading.');
          return;
        }
        const sentence = sentences[index] ?? '';
        const current = settings();
        if (current.highlight !== false) highlightSentence(root, sentence);
        else clearReadingHighlight();
        const utterance = new SpeechSynthesisUtterance(sentence);
        utterance.rate = clampRate(current.rate);
        const voiceURI = typeof current.voiceURI === 'string' ? current.voiceURI : '';
        if (voiceURI) {
          const voice = speech.getVoices().find((item) => item.voiceURI === voiceURI);
          if (voice) utterance.voice = voice;
        }
        utterance.onend = () => {
          if (stopped || generation !== turn) return;
          index += 1;
          speakNext();
        };
        utterance.onerror = (event) => {
          if (event.error === 'interrupted' || event.error === 'canceled') return;
          ctx?.notify('Read aloud stopped unexpectedly.', 'warning');
          stopSpeech();
        };
        status = 'speaking';
        speech.speak(utterance);
      };
      speakNext();
    }, 40);
  }

  function pauseOrResume(): void {
    const speech = synth();
    if (!speech || stopped) return;
    if (status === 'paused') {
      speech.resume();
      status = 'speaking';
      ctx?.announce('Reading resumed.');
      return;
    }
    speech.pause();
    status = 'paused';
    ctx?.announce('Reading paused.');
  }

  return defineModule({
    id: TTS_ID,
    owner: 'A',
    apiVersion: API_VERSION,
    title: 'Read aloud',
    group: 'reading',
    settings: [
      { key: 'rate', type: 'number', default: 1, min: 0.6, max: 1.6, step: 0.1 },
      { key: 'highlight', type: 'boolean', default: true },
      {
        key: 'voiceURI',
        type: 'enum',
        default: '',
        options: deviceVoices(),
      },
    ],
    controls: [
      { kind: 'action', id: 'speak', label: 'Read aloud' },
      { kind: 'action', id: 'pause', label: 'Pause or resume' },
      { kind: 'action', id: 'stop', label: 'Stop reading' },
      { kind: 'slider', setting: 'rate', label: 'Speaking rate', unit: '×' },
      { kind: 'select', setting: 'voiceURI', label: 'Voice' },
      {
        kind: 'toggle',
        setting: 'highlight',
        label: 'Highlight the sentence being read',
        description: 'Rate applies from the next sentence. Voices are this device’s voices, when the browser has already listed them.',
      },
    ],

    init(context) {
      ctx = context;
      unsub = context.bus.on('view:changed', () => stopSpeech());
    },

    apply() {
      /* Speech starts only from an action. Settings are read when the next sentence begins. */
    },

    onAction(id) {
      if (id === 'speak') speak();
      else if (id === 'pause') pauseOrResume();
      else if (id === 'stop') {
        stopSpeech();
        ctx?.announce('Reading stopped.');
      }
    },

    teardown() {
      stopSpeech();
      unsub?.();
      unsub = null;
      ctx?.style.removeRules(RULES);
      ctx = null;
    },
  });
}

export const tts = createTts();
