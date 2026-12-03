/**
 * Company A settings for the shared apiVersion 1 preference object.
 * Keys live under modules["a.*"]. Other companies' modules in the same
 * object are preserved when we save.
 */

export const PREF_KEY = 'iic.prefs'

export const MODULE_IDS = {
  textSize: 'a.text-size',
  contrast: 'a.contrast',
  focus: 'a.focus',
  images: 'a.images',
  lens: 'a.lens',
  speech: 'a.tts',
} as const

export type ContrastMode = 'default' | 'high' | 'dark' | 'inverted'

export type VisualSettings = {
  scale: number
  contrast: ContrastMode
  focusEnhanced: boolean
  showImageNotes: boolean
  lens: boolean
  speechRate: number
  highlight: boolean
  voiceURI: string
}

export const DEFAULT_SETTINGS: VisualSettings = {
  scale: 1,
  contrast: 'default',
  focusEnhanced: false,
  showImageNotes: false,
  lens: false,
  speechRate: 1,
  highlight: true,
  voiceURI: '',
}

export const CONTRAST_OPTIONS: { value: ContrastMode; label: string; hint: string }[] = [
  { value: 'default', label: 'Default', hint: 'Use the page’s own colours.' },
  { value: 'high', label: 'High contrast', hint: 'Black text on a white background.' },
  { value: 'dark', label: 'Dark', hint: 'Light text on a black background.' },
  {
    value: 'inverted',
    label: 'Inverted',
    hint: 'Reverses colours. Photos are put back. Background patterns may stay reversed.',
  },
]

export type Preset = {
  id: string
  label: string
  description: string
  patch: Pick<VisualSettings, 'scale' | 'contrast' | 'focusEnhanced' | 'showImageNotes'>
}

export const PRESETS: Preset[] = [
  {
    id: 'larger-clearer',
    label: 'Larger and clearer',
    description: 'Bigger page, high contrast, stronger focus, and image notes.',
    patch: { scale: 1.5, contrast: 'high', focusEnhanced: true, showImageNotes: true },
  },
  {
    id: 'dark-clear',
    label: 'Dark and clear',
    description: 'A slightly larger page with light text on a dark background.',
    patch: { scale: 1.2, contrast: 'dark', focusEnhanced: true, showImageNotes: false },
  },
]

const CONTRAST_MODES = new Set<ContrastMode>(['default', 'high', 'dark', 'inverted'])

export function clampScale(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return DEFAULT_SETTINGS.scale
  const stepped = Math.round(number * 10) / 10
  return Math.min(2, Math.max(1, stepped))
}

export function clampRate(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return DEFAULT_SETTINGS.speechRate
  const stepped = Math.round(number * 10) / 10
  return Math.min(1.6, Math.max(0.6, stepped))
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function readContrast(value: unknown): ContrastMode {
  return typeof value === 'string' && CONTRAST_MODES.has(value as ContrastMode)
    ? (value as ContrastMode)
    : 'default'
}

function readVoice(value: unknown): string {
  if (typeof value !== 'string') return ''
  if (value.length > 300) return ''
  if (/[\u0000-\u001F]/.test(value)) return ''
  return value
}

function readModuleMap(raw: unknown): Record<string, Record<string, unknown>> {
  if (!raw || typeof raw !== 'object') return {}
  const modules = (raw as { modules?: unknown }).modules
  if (!modules || typeof modules !== 'object' || Array.isArray(modules)) return {}
  const out: Record<string, Record<string, unknown>> = {}
  for (const [key, value] of Object.entries(modules)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = value as Record<string, unknown>
    }
  }
  return out
}

export function readSettings(raw: unknown): VisualSettings {
  const modules = readModuleMap(raw)
  const text = modules[MODULE_IDS.textSize] ?? {}
  const contrast = modules[MODULE_IDS.contrast] ?? {}
  const focus = modules[MODULE_IDS.focus] ?? {}
  const images = modules[MODULE_IDS.images] ?? {}
  const lens = modules[MODULE_IDS.lens] ?? {}
  const speech = modules[MODULE_IDS.speech] ?? {}
  return {
    scale: clampScale(text.scale),
    contrast: readContrast(contrast.mode),
    focusEnhanced: readBool(focus.enhanced, false),
    showImageNotes: readBool(images.showNotes, false),
    lens: readBool(lens.enabled, false),
    speechRate: clampRate(speech.rate),
    highlight: readBool(speech.highlight, true),
    voiceURI: readVoice(speech.voiceURI),
  }
}

export type StoredPrefs = {
  schemaVersion: 1
  modules: Record<string, Record<string, boolean | number | string>>
}

export function mergeStoredPrefs(raw: unknown, settings: VisualSettings): StoredPrefs {
  const existing = readModuleMap(raw)
  const modules: StoredPrefs['modules'] = {}
  for (const [key, value] of Object.entries(existing)) {
    const clean: Record<string, boolean | number | string> = {}
    for (const [settingKey, settingValue] of Object.entries(value)) {
      if (
        typeof settingValue === 'boolean' ||
        typeof settingValue === 'number' ||
        typeof settingValue === 'string'
      ) {
        clean[settingKey] = settingValue
      }
    }
    modules[key] = clean
  }
  modules[MODULE_IDS.textSize] = { scale: settings.scale }
  modules[MODULE_IDS.contrast] = { mode: settings.contrast }
  modules[MODULE_IDS.focus] = { enhanced: settings.focusEnhanced }
  modules[MODULE_IDS.images] = { showNotes: settings.showImageNotes }
  modules[MODULE_IDS.lens] = { enabled: settings.lens }
  modules[MODULE_IDS.speech] = {
    rate: settings.speechRate,
    highlight: settings.highlight,
    voiceURI: settings.voiceURI,
  }
  return { schemaVersion: 1, modules }
}

export function presetMatches(settings: VisualSettings, preset: Preset): boolean {
  return (Object.keys(preset.patch) as (keyof Preset['patch'])[]).every(
    (key) => settings[key] === preset.patch[key],
  )
}

export function applyPreset(settings: VisualSettings, preset: Preset): VisualSettings {
  return { ...settings, ...preset.patch }
}
