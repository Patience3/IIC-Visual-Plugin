import { useEffect, useRef, useState } from 'react'
import {
  CONTRAST_OPTIONS,
  PRESETS,
  presetMatches,
} from '../settings/settings'
import { imageAuthorNote, imageStatusLabel } from '../page/images'
import { useSession } from '../session/Session'

function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    const load = () => setVoices(synth.getVoices())
    load()
    synth.addEventListener('voiceschanged', load)
    return () => synth.removeEventListener('voiceschanged', load)
  }, [])
  return voices
}

export function Toolbar({ defaultOpen }: { defaultOpen: boolean }) {
  const session = useSession()
  const [open, setOpen] = useState(defaultOpen)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const wasOpen = useRef(false)
  const openRef = useRef(open)
  openRef.current = open
  const voices = useVoices()

  useEffect(() => {
    if (!session.ready) return
    if (open && !wasOpen.current) panelRef.current?.focus()
    if (!open && wasOpen.current) launcherRef.current?.focus()
    wasOpen.current = open
  }, [open, session.ready])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && event.shiftKey && event.code === 'KeyA') {
        event.preventDefault()
        setOpen((value) => !value)
      } else if (event.key === 'Escape' && openRef.current) {
        event.preventDefault()
        setOpen(false)
      }
    }
    const host = document.getElementById('iic-visual-host')
    const onToggle = () => setOpen((value) => !value)
    document.addEventListener('keydown', onKey)
    host?.addEventListener('iic-toggle', onToggle)
    return () => {
      document.removeEventListener('keydown', onKey)
      host?.removeEventListener('iic-toggle', onToggle)
    }
  }, [])

  if (!session.ready) {
    return (
      <div className="dock">
        <button type="button" className="launcher" disabled>
          Access
        </button>
      </div>
    )
  }

  const { settings } = session
  const problems = session.images.filter((image) => image.status === 'missing' || image.status === 'weak')

  return (
    <>
      {settings.lens && session.lensText ? (
        <p className="lens" role="status" aria-live="polite">
          {session.lensText}
        </p>
      ) : null}
      <div className={settings.lens && session.lensText ? 'dock dock-raised' : 'dock'}>
        {open ? (
          <div
            className="panel"
            id="iic-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="false"
            aria-labelledby="iic-title"
            tabIndex={-1}
          >
            <div className="panel-head">
              <div>
                <h2 id="iic-title">Classroom access</h2>
                <p className="lede">Adjust this page for how you read. Saved on this device only.</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>

            <h3>Presets</h3>
            <div className="presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset"
                  aria-pressed={presetMatches(settings, preset)}
                  onClick={() => session.applyNamedPreset(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="preset-help">
              {PRESETS.find((preset) => presetMatches(settings, preset))?.description ??
                'Presets change the page appearance. Speaking rate stays as you set it.'}
            </p>

            <h3>See</h3>
            <label className="field">
              <span className="field-label">
                <span>Text and page size</span>
                <span className="value">{Math.round(settings.scale * 100)}%</span>
              </span>
              <input
                type="range"
                min={100}
                max={200}
                step={10}
                value={Math.round(settings.scale * 100)}
                aria-valuemin={100}
                aria-valuemax={200}
                aria-valuenow={Math.round(settings.scale * 100)}
                aria-valuetext={`${Math.round(settings.scale * 100)} percent`}
                onChange={(event) => session.setScale(Number(event.target.value))}
              />
            </label>
            <p className="hint">Zooms the page, so text, buttons and layout grow together.</p>

            <fieldset className="segment">
              <legend>Contrast</legend>
              {CONTRAST_OPTIONS.map((option) => (
                <label key={option.value}>
                  <input
                    type="radio"
                    name="iic-contrast"
                    value={option.value}
                    checked={settings.contrast === option.value}
                    onChange={() => session.setContrast(option.value)}
                  />{' '}
                  {option.label}
                </label>
              ))}
            </fieldset>
            <p className="hint">{CONTRAST_OPTIONS.find((option) => option.value === settings.contrast)?.hint}</p>

            <label className="switch">
              <input
                type="checkbox"
                checked={settings.focusEnhanced}
                onChange={(event) => session.setFocusEnhanced(event.target.checked)}
              />
              <span>Stronger focus outline</span>
            </label>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.lens}
                onChange={(event) => session.setLens(event.target.checked)}
              />
              <span>Text lens</span>
            </label>
            {settings.lens ? (
              <p className="hint">Move the pointer over a paragraph, or tab to one. It appears enlarged.</p>
            ) : null}
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.showImageNotes}
                onChange={(event) => session.setShowImageNotes(event.target.checked)}
              />
              <span>Image descriptions</span>
            </label>
            {settings.showImageNotes ? (
              <>
                <p className="hint">
                  {problems.length === 0
                    ? 'Every image on this page has a description, or is marked decorative.'
                    : `${problems.length} ${problems.length === 1 ? 'image needs' : 'images need'} a better description from the author.`}
                </p>
                <ul className="image-list">
                  {session.images.map((image) => (
                    <li key={image.index}>
                      <button type="button" onClick={() => session.showImage(image.index)}>
                        Image {image.index + 1}: {imageStatusLabel(image.status)}
                      </button>
                      <p className="image-copy">{imageAuthorNote(image)}</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            <h3>Read aloud</h3>
            <p className="speech-note">Reads selected text, or the main lecture if nothing is selected.</p>
            <div className="speech-row">
              {session.speechStatus === 'speaking' ? (
                <button type="button" onClick={session.pause}>
                  Pause
                </button>
              ) : session.speechStatus === 'paused' ? (
                <button type="button" onClick={session.resume}>
                  Resume
                </button>
              ) : (
                <button type="button" onClick={session.speak}>
                  Read aloud
                </button>
              )}
              <button type="button" onClick={session.stopSpeech} disabled={session.speechStatus === 'idle'}>
                Stop
              </button>
            </div>
            {session.speechError ? (
              <p className="hint" role="alert">
                {session.speechError}
              </p>
            ) : null}
            <label className="field">
              <span className="field-label">
                <span>Speaking rate</span>
                <span className="value">{settings.speechRate.toFixed(1)}×</span>
              </span>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={settings.speechRate}
                aria-valuetext={`${settings.speechRate.toFixed(1)} times`}
                onChange={(event) => session.setSpeechRate(Number(event.target.value))}
              />
            </label>
            <p className="hint">Rate applies from the next sentence.</p>
            {voices.length > 0 ? (
              <label className="field">
                <span>Voice</span>
                <select
                  className="voice"
                  value={settings.voiceURI}
                  onChange={(event) => session.setVoiceURI(event.target.value)}
                >
                  <option value="">Device default</option>
                  {voices.map((voice, index) => (
                    <option key={`${voice.voiceURI}-${index}`} value={voice.voiceURI}>
                      {voice.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.highlight}
                onChange={(event) => session.setHighlight(event.target.checked)}
              />
              <span>Highlight the sentence being read</span>
            </label>

            <button type="button" className="reset" onClick={session.reset}>
              Reset all
            </button>
            <p className="privacy">Nothing is sent away. These tools do not ask what your disability is.</p>
            <p className="live" role="status" aria-live="polite">
              {session.statusMessage}
            </p>
          </div>
        ) : null}
        <button
          ref={launcherRef}
          type="button"
          className="launcher"
          aria-expanded={open}
          aria-controls="iic-panel"
          aria-keyshortcuts="Alt+Shift+A"
          aria-label={open ? 'Close classroom access tools' : 'Open classroom access tools'}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="mark" aria-hidden="true">
            Aa
          </span>
          Access
        </button>
      </div>
    </>
  )
}
