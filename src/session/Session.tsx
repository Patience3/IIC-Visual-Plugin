import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { applyPage, clearPage, positionImageNotes } from '../page/effects'
import { focusImage, type ImageFinding } from '../page/images'
import { eventIsInsideTools, lensTextFrom } from '../page/lens'
import {
  DEFAULT_SETTINGS,
  PRESETS,
  applyPreset,
  type ContrastMode,
  type VisualSettings,
} from '../settings/settings'
import { createStore, type SettingsStore } from './storage'
import { PageReader, type ReaderStatus } from '../speech/reader'

type SessionContextValue = {
  ready: boolean
  settings: VisualSettings
  images: ImageFinding[]
  lensText: string
  speechStatus: ReaderStatus
  speechError: string
  statusMessage: string
  setScale: (percent: number) => void
  setContrast: (mode: ContrastMode) => void
  setFocusEnhanced: (on: boolean) => void
  setShowImageNotes: (on: boolean) => void
  setLens: (on: boolean) => void
  setSpeechRate: (rate: number) => void
  setHighlight: (on: boolean) => void
  setVoiceURI: (uri: string) => void
  applyNamedPreset: (id: string) => void
  reset: () => void
  speak: () => void
  pause: () => void
  resume: () => void
  stopSpeech: () => void
  showImage: (index: number) => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

function keepPlace(change: () => void): void {
  const scrolling = document.documentElement.scrollHeight - window.innerHeight
  const ratio = scrolling > 0 ? window.scrollY / scrolling : 0
  const x = window.scrollX
  change()
  requestAnimationFrame(() => {
    const next = document.documentElement.scrollHeight - window.innerHeight
    window.scrollTo(x, ratio * Math.max(0, next))
  })
}

export function SessionProvider({
  persist,
  children,
}: {
  persist: 'local' | 'extension'
  children: ReactNode
}) {
  const store = useRef<SettingsStore | null>(null)
  if (!store.current) store.current = createStore(persist)
  const [ready, setReady] = useState(false)
  const [settings, setSettings] = useState<VisualSettings>(DEFAULT_SETTINGS)
  const [images, setImages] = useState<ImageFinding[]>([])
  const [lensText, setLensText] = useState('')
  const [speechStatus, setSpeechStatus] = useState<ReaderStatus>('idle')
  const [speechError, setSpeechError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const readerRef = useRef<PageReader | null>(null)
  if (!readerRef.current) {
    readerRef.current = new PageReader({
      onStatus: setSpeechStatus,
      onError: setSpeechError,
      getSettings: () => settingsRef.current,
    })
  }

  useEffect(() => {
    let live = true
    void store.current?.load().then((loaded) => {
      if (!live) return
      setSettings(loaded)
      setReady(true)
    })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    if (!ready || !store.current) return
    keepPlace(() => {
      void store.current?.save(settings)
      setImages(applyPage(settings))
    })
  }, [ready, settings])

  useEffect(() => {
    return () => {
      readerRef.current?.stop()
      clearPage()
    }
  }, [])

  useEffect(() => {
    if (!ready || !settings.showImageNotes) return
    let frame = 0
    const sync = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => positionImageNotes())
    }
    window.addEventListener('scroll', sync, true)
    window.addEventListener('resize', sync)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', sync, true)
      window.removeEventListener('resize', sync)
    }
  }, [ready, settings.showImageNotes, settings.scale, settings.contrast])

  useEffect(() => {
    if (!settings.lens) return
    const onPoint = (event: Event) => {
      if (eventIsInsideTools(event)) return
      const target = event.target
      if (!(target instanceof Element)) return
      const next = lensTextFrom(target)
      if (!next) return
      setLensText((current) => (current === next ? current : next))
    }
    document.addEventListener('pointerover', onPoint)
    document.addEventListener('focusin', onPoint)
    return () => {
      document.removeEventListener('pointerover', onPoint)
      document.removeEventListener('focusin', onPoint)
    }
  }, [settings.lens])

  const value = useMemo<SessionContextValue>(() => {
    const patch = (next: VisualSettings, message: string) => {
      setSettings(next)
      setStatusMessage(message)
    }
    return {
      ready,
      settings,
      images,
      lensText,
      speechStatus,
      speechError,
      statusMessage,
      setScale: (percent) => {
        const scale = Math.round(percent) / 100
        patch({ ...settings, scale }, `Page size ${Math.round(scale * 100)} percent`)
      },
      setContrast: (mode) => {
        const labels = {
          default: 'Page colours restored',
          high: 'High contrast on',
          dark: 'Dark background on',
          inverted: 'Inverted colours on',
        } satisfies Record<ContrastMode, string>
        patch({ ...settings, contrast: mode }, labels[mode])
      },
      setFocusEnhanced: (on) =>
        patch({ ...settings, focusEnhanced: on }, on ? 'Stronger focus outline on' : 'Focus outline restored'),
      setShowImageNotes: (on) =>
        patch(
          { ...settings, showImageNotes: on },
          on ? 'Image descriptions shown' : 'Image descriptions hidden',
        ),
      setLens: (on) => patch({ ...settings, lens: on }, on ? 'Text lens on' : 'Text lens off'),
      setSpeechRate: (rate) => patch({ ...settings, speechRate: rate }, `Speaking rate ${rate.toFixed(1)} times`),
      setHighlight: (on) =>
        patch({ ...settings, highlight: on }, on ? 'Reading highlight on' : 'Reading highlight off'),
      setVoiceURI: (uri) => patch({ ...settings, voiceURI: uri }, 'Voice updated'),
      applyNamedPreset: (id) => {
        const preset = PRESETS.find((item) => item.id === id)
        if (!preset) return
        patch(applyPreset(settings, preset), `${preset.label} applied`)
      },
      reset: () => {
        readerRef.current?.stop()
        patch({ ...DEFAULT_SETTINGS }, 'Settings reset. The page is back to its original appearance.')
      },
      speak: () => readerRef.current?.speak(),
      pause: () => readerRef.current?.pause(),
      resume: () => readerRef.current?.resume(),
      stopSpeech: () => readerRef.current?.stop(),
      showImage: (index) => focusImage(index),
    }
  }, [images, lensText, ready, settings, speechError, speechStatus, statusMessage])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}
