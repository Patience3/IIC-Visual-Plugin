import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SETTINGS,
  MODULE_IDS,
  applyPreset,
  mergeStoredPrefs,
  presetMatches,
  readSettings,
  PRESETS,
} from './settings'

describe('readSettings', () => {
  it('returns defaults for empty or corrupt storage', () => {
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(readSettings('nope')).toEqual(DEFAULT_SETTINGS)
    expect(readSettings({ modules: { 'a.text-size': { scale: 'large' } } })).toMatchObject({
      scale: 1,
    })
  })

  it('clamps scale and speech rate onto the supported steps', () => {
    const settings = readSettings({
      modules: {
        'a.text-size': { scale: 9 },
        'a.tts': { rate: 0.01, highlight: false, voiceURI: 'good-voice' },
      },
    })
    expect(settings.scale).toBe(2)
    expect(settings.speechRate).toBe(0.6)
    expect(settings.highlight).toBe(false)
    expect(settings.voiceURI).toBe('good-voice')
  })

  it('drops a voice name that contains control characters', () => {
    const settings = readSettings({
      modules: { 'a.tts': { voiceURI: 'bad\u0000voice' } },
    })
    expect(settings.voiceURI).toBe('')
  })

  it('ignores an unknown contrast mode', () => {
    expect(readSettings({ modules: { 'a.contrast': { mode: 'sepia' } } }).contrast).toBe('default')
  })
})

describe('mergeStoredPrefs', () => {
  it('keeps another company’s module while replacing ours', () => {
    const merged = mergeStoredPrefs(
      {
        schemaVersion: 1,
        modules: {
          'b.reading-mode': { enabled: true, lineHeight: 1.8 },
          'a.text-size': { scale: 1 },
          'a.contrast': { mode: 'default', extra: { nested: true } },
        },
      },
      { ...DEFAULT_SETTINGS, scale: 1.4, contrast: 'dark' },
    )
    expect(merged.modules['b.reading-mode']).toEqual({ enabled: true, lineHeight: 1.8 })
    expect(merged.modules[MODULE_IDS.textSize]).toEqual({ scale: 1.4 })
    expect(merged.modules[MODULE_IDS.contrast]).toEqual({ mode: 'dark' })
    expect(merged.schemaVersion).toBe(1)
  })
})

describe('presets', () => {
  it('matches only when every patched field is equal', () => {
    const next = applyPreset(DEFAULT_SETTINGS, PRESETS[0])
    expect(presetMatches(next, PRESETS[0])).toBe(true)
    expect(presetMatches({ ...next, scale: 1.2 }, PRESETS[0])).toBe(false)
    expect(next.speechRate).toBe(DEFAULT_SETTINGS.speechRate)
  })
})
