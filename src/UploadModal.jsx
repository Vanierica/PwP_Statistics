import { offline, saveEvent } from './archive'
import React, { useEffect, useRef, useState } from 'react'
import { CloudUpload, Download, FileCheck2, X } from 'lucide-react'
import template from './turnier-vorlage.json'
import { date, download, money, plural } from './format'
import { tournamentSchema } from './schema'
import './upload.css'

const failures = {
  400: 'Die Daten sind ungültig. Bitte vergleiche sie mit der Vorlage.',
  401: 'Der Upload-Schlüssel stimmt nicht.',
  403: 'Der Server erlaubt diesen Upload nicht.',
  409: 'Das Turnier wurde inzwischen geändert. Lade die Seite neu und prüfe den aktuellen Stand.',
  413: 'Die Datei ist zu groß. Bitte verwende höchstens 2 MB.',
  507: 'Das Archiv konnte nicht gespeichert werden. Bitte prüfe den freien Speicher und die Schreibrechte für den Ordner „archiv“.',
}

function checkData(raw) {
  const result = tournamentSchema.safeParse(raw)
  if (!result.success) {
    const issue = result.error.issues[0]
    // Unknown JSON keys and native parse errors can contain arbitrary file content.
    const field = issue.path.length ? ' bei „' + issue.path.join('.') + '“' : ''
    const hint = issue.code === 'custom' ? issue.message : 'Bitte mit der Vorlage vergleichen.'
    return { error: 'Fehlende oder ungültige Angabe' + field + '. ' + hint }
  }
  if (result.data.id === 'demo')
    return { error: 'Die ID „demo“ ist reserviert. Bitte wähle eine eigene Turnier-ID.' }
  return { data: result.data }
}

export default function UploadModal({ store, events, onSave, close }) {
  const dialog = useRef(null)
  const summary = useRef(null)
  const alert = useRef(null)
  const picker = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const existing = events.find((t) => t.id === data?.id)
  const ready = store.enabled && data && (!existing || confirmed) && !saving && !reading

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    // Mobile keyboards can shrink the visible area without changing 100dvh.
    const viewport = window.visualViewport
    function fitViewport() {
      if (viewport.scale !== 1) return
      node.style.setProperty('--upload-height', viewport.height + 'px')
      node.style.setProperty('--upload-top', viewport.offsetTop + 'px')
      node.toggleAttribute('data-short', viewport.height < 220)
      node.querySelector('.upload-key input:focus')?.scrollIntoView({ block: 'nearest' })
    }
    if (viewport) {
      fitViewport()
      viewport.addEventListener('resize', fitViewport)
      viewport.addEventListener('scroll', fitViewport)
    }
    return () => {
      viewport?.removeEventListener('resize', fitViewport)
      viewport?.removeEventListener('scroll', fitViewport)
      node.close()
    }
  }, [])

  useEffect(() => {
    if (error) alert.current?.scrollIntoView({ block: 'nearest' })
    else if (data) summary.current?.scrollIntoView({ block: 'start' })
  }, [data, error])

  async function select(files) {
    if (!files.length || saving || reading) return
    setData(null)
    setError('')
    setConfirmed(false)
    if (files.length !== 1) return setError('Bitte nur eine Turnierdatei auswählen.')
    const file = files[0]
    if (file.size > 2 * 1024 * 1024) return setError(failures[413])
    setReading(true)
    try {
      const result = checkData(JSON.parse(await file.text()))
      if (result.error) setError(result.error)
      else setData(result.data)
    } catch {
      setError('Die Datei konnte nicht als JSON gelesen werden. Bitte prüfe das Format.')
    } finally {
      setReading(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!ready) return
    const revision = store.tournaments.find((row) => row.data.id === data.id)?.revision ?? 0
    const key = store.locked ? event.currentTarget.elements.key.value : undefined
    setError('')
    setSaving(true)
    try {
      const result = await saveEvent({ data, revision, key })
      if (failures[result.status]) return setError(failures[result.status])
      if (result.revision !== revision + 1) throw new Error()
      onSave(data, result.revision)
    } catch {
      setError('Speichern konnte nicht bestätigt werden. Bitte lade die Seite neu und prüfe das Archiv.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      className="upload-modal"
      ref={dialog}
      aria-labelledby="upload-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!saving) close()
      }}
    >
      <form onSubmit={submit}>
        <div className="upload-heading">
          <h2 id="upload-title">Daten hochladen</h2>
          <button type="button" aria-label="Schließen" onClick={close} disabled={saving}>
            <X />
          </button>
        </div>
        <div className="upload-fields">
          <p className="muted">
            Lade ein Turnier als JSON-Datei hoch. Wähle eine neue ID für ein neues Turnier oder verwende die
            bisherige ID für eine Aktualisierung.
            {offline && ' In dieser HTML-Datei werden Uploads nur in diesem Browser gespeichert.'}
          </p>
          <button
            type="button"
            className="textlink"
            onClick={() => download(template, 'turnier-vorlage.json')}
          >
            <Download size={17} />
            JSON-Vorlage herunterladen
          </button>
          {store.enabled ? (
            <>
              <input
                hidden
                ref={picker}
                type="file"
                accept=".json,application/json"
                aria-label="Turnierdatei"
                onChange={(e) => {
                  select(e.target.files)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                className={'upload-drop' + (dragging ? ' dragging' : '')}
                disabled={reading || saving}
                onClick={() => picker.current.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  select(e.dataTransfer.files)
                }}
              >
                {data ? <FileCheck2 /> : <CloudUpload />}
                <strong>
                  {reading
                    ? 'Datei wird geprüft …'
                    : data
                      ? 'Andere Datei auswählen'
                      : 'Datei auswählen oder hier ablegen'}
                </strong>
                <span className="muted">JSON · maximal 2 MB</span>
              </button>
              {data && (
                <div ref={summary} className="upload-summary" aria-live="polite">
                  <strong>{data.name}</strong>
                  <span>
                    {[
                      date(data),
                      data.location,
                      data.participants != null && data.participants + ' Teilnehmende',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <span>
                    {[
                      plural(data.standings.length, 'Platzierung', 'Platzierungen'),
                      plural(data.origins.length, 'Ort', 'Orte'),
                      data.donation != null && money(data.donation) + ' Spenden',
                      data.donationPlan && plural(data.donationPlan.length, 'Spendenziel', 'Spendenziele'),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <span className="muted">ID: {data.id}</span>
                </div>
              )}
              {existing && (
                <label className="upload-confirm">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    required
                    disabled={saving}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  <span>
                    Ich möchte alle Daten von „{existing.name}“ ({date(existing)}) ersetzen.
                    {existing.origins.length > 0 &&
                      !data.origins.length &&
                      ' Dabei entfällt die bisherige Herkunftskarte.'}
                  </span>
                </label>
              )}
              {store.locked && (
                <label className="upload-key">
                  Upload-Schlüssel
                  <input type="password" name="key" required autoComplete="off" disabled={saving} />
                </label>
              )}
            </>
          ) : (
            <p className="upload-summary" role="status">
              {store.enabled === false
                ? 'Der Upload ist auf diesem Server deaktiviert. Du kannst die Vorlage trotzdem herunterladen.'
                : 'Das Turnierarchiv ist noch nicht verfügbar. Bitte lade die Seite bei Bedarf neu.'}
            </p>
          )}
          {error && (
            <p ref={alert} className="upload-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="upload-actions">
          <button type="button" className="secondary" onClick={close} disabled={saving}>
            {store.enabled ? 'Abbrechen' : 'Schließen'}
          </button>
          {store.enabled && (
            <button className="primary" type="submit" disabled={!ready}>
              {saving ? 'Speichern …' : existing ? 'Turnier ersetzen' : 'Turnier speichern'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
