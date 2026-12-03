import type { VisualSettings } from '../settings/settings'
import { clearReadingHighlight, highlightSentence } from '../page/effects'
import { splitSentences } from './sentences'

export type ReaderStatus = 'idle' | 'speaking' | 'paused'

type SpeechSettings = Pick<VisualSettings, 'speechRate' | 'highlight' | 'voiceURI'>

function textToRead(): { root: HTMLElement | null; text: string } {
  const selection = window.getSelection()
  const selected = selection?.toString().replace(/\s+/g, ' ').trim() ?? ''
  const anchor = selection?.anchorNode
  const anchorElement = anchor instanceof Element ? anchor : anchor?.parentElement
  const insideTools = anchorElement?.getRootNode() instanceof ShadowRoot
  if (selected && selection && !selection.isCollapsed && !insideTools) {
    const root = anchorElement?.closest('main, body')
    return { root: root instanceof HTMLElement ? root : document.body, text: selected }
  }
  const main = document.querySelector('main')
  if (!(main instanceof HTMLElement)) return { root: null, text: '' }
  return { root: main, text: main.innerText }
}

export class PageReader {
  private stopped = true
  private generation = 0

  constructor(
    private readonly hooks: {
      onStatus: (status: ReaderStatus) => void
      onError: (message: string) => void
      getSettings: () => SpeechSettings
    },
  ) {}

  speak(): void {
    if (!('speechSynthesis' in window)) {
      this.hooks.onError('Read aloud is not available in this browser.')
      this.hooks.onStatus('idle')
      return
    }
    const { root, text } = textToRead()
    const sentences = splitSentences(text)
    if (!root || sentences.length === 0) {
      this.hooks.onError('There is no main content to read. Select some text, then try again.')
      this.hooks.onStatus('idle')
      return
    }
    const generation = ++this.generation
    this.stopped = true
    window.speechSynthesis.cancel()
    clearReadingHighlight()
    this.hooks.onError('')
    window.setTimeout(() => {
      if (this.generation !== generation) return
      this.stopped = false
      let index = 0
      const speakNext = () => {
        if (this.stopped || this.generation !== generation) return
        if (index >= sentences.length) {
          clearReadingHighlight()
          this.hooks.onStatus('idle')
          return
        }
        const sentence = sentences[index] ?? ''
        const settings = this.hooks.getSettings()
        if (settings.highlight) highlightSentence(root, sentence)
        else clearReadingHighlight()
        const utterance = new SpeechSynthesisUtterance(sentence)
        utterance.rate = settings.speechRate
        if (settings.voiceURI) {
          const voice = window.speechSynthesis
            .getVoices()
            .find((item) => item.voiceURI === settings.voiceURI)
          if (voice) utterance.voice = voice
        }
        utterance.onend = () => {
          if (this.stopped || this.generation !== generation) return
          index += 1
          speakNext()
        }
        utterance.onerror = (event) => {
          if (event.error === 'interrupted' || event.error === 'canceled') return
          this.hooks.onError('Read aloud stopped unexpectedly.')
          this.stop()
        }
        this.hooks.onStatus('speaking')
        window.speechSynthesis.speak(utterance)
      }
      speakNext()
    }, 40)
  }

  pause(): void {
    if (!('speechSynthesis' in window) || this.stopped) return
    window.speechSynthesis.pause()
    this.hooks.onStatus('paused')
  }

  resume(): void {
    if (!('speechSynthesis' in window) || this.stopped) return
    window.speechSynthesis.resume()
    this.hooks.onStatus('speaking')
  }

  stop(options?: { silent?: boolean }): void {
    this.generation += 1
    this.stopped = true
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    clearReadingHighlight()
    if (!options?.silent) this.hooks.onStatus('idle')
  }
}
