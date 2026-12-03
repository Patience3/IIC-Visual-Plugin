import {
  DEFAULT_SETTINGS,
  PREF_KEY,
  mergeStoredPrefs,
  readSettings,
  type VisualSettings,
} from '../settings/settings'

export interface SettingsStore {
  load(): Promise<VisualSettings>
  save(settings: VisualSettings): Promise<void>
}

function chain(save: (settings: VisualSettings) => Promise<void>): SettingsStore['save'] {
  let queue = Promise.resolve()
  return (settings) => {
    queue = queue
      .then(() => save(settings))
      .then(() => undefined)
      .catch(() => undefined)
    return queue
  }
}

function createMemoryStore(): SettingsStore {
  let current: unknown = null
  return {
    async load() {
      return readSettings(current)
    },
    async save(settings) {
      current = mergeStoredPrefs(current, settings)
    },
  }
}

function createLocalStore(): SettingsStore {
  const save = async (settings: VisualSettings) => {
    let current: unknown = null
    try {
      const text = localStorage.getItem(PREF_KEY)
      current = text ? (JSON.parse(text) as unknown) : null
    } catch {
      current = null
    }
    localStorage.setItem(PREF_KEY, JSON.stringify(mergeStoredPrefs(current, settings)))
  }
  return {
    async load() {
      try {
        const text = localStorage.getItem(PREF_KEY)
        if (!text) return { ...DEFAULT_SETTINGS }
        return readSettings(JSON.parse(text) as unknown)
      } catch {
        return { ...DEFAULT_SETTINGS }
      }
    },
    save: chain(save),
  }
}

function createChromeStore(area: IicChromeStorage): SettingsStore {
  const readRaw = () =>
    new Promise<unknown>((resolve) => {
      area.get(PREF_KEY, (items) => resolve(items[PREF_KEY]))
    })
  const save = async (settings: VisualSettings) => {
    const current = await readRaw()
    await new Promise<void>((resolve) => {
      area.set({ [PREF_KEY]: mergeStoredPrefs(current, settings) }, () => resolve())
    })
  }
  return {
    async load() {
      return readSettings(await readRaw())
    },
    save: chain(save),
  }
}

export function createStore(persist: 'local' | 'extension'): SettingsStore {
  if (persist === 'extension' && typeof chrome !== 'undefined' && chrome.storage?.local) {
    return createChromeStore(chrome.storage.local)
  }
  if (persist === 'local') return createLocalStore()
  return createMemoryStore()
}
