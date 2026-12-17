import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Hand, LocateFixed, Search } from 'lucide-react'
import { createOriginMap } from './map/geography.js'
import geographyUrl from './map/geography.json?url'
import creditsUrl from './map/credits.txt?url'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import './heatmap.css'

const countries = new Intl.DisplayNames(['de'], { type: 'region' })
const compare = (a, b) => b.n - a.n || a.city.localeCompare(b.city, 'de')

export default function Heatmap({ origins, entries = false }) {
  const canvas = useRef(null)
  const [map, setMap] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [heat, setHeat] = useState(true)
  const [numbers, setNumbers] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const sorted = useMemo(() => [...origins].sort(compare), [origins])
  const term = search.trim().toLocaleLowerCase('de')
  const visible = sorted.filter(({ country, city }) =>
    [city, country, countries.of(country)].some((value) => value.toLocaleLowerCase('de').includes(term)),
  )

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const controller = new AbortController()
    let instance
    // An accordion can initially be hidden. Wait for actual dimensions before
    // fitting the markers, and skip the map download until the user opens it.
    const observer = new ResizeObserver(async () => {
      if (!element.clientWidth || !element.clientHeight) return
      observer.disconnect()
      try {
        const response = await fetch(geographyUrl, { signal: controller.signal })
        if (!response.ok) throw new Error('Kartenmaterial fehlt')
        const geography = await response.json()
        if (controller.signal.aborted) return
        instance = createOriginMap(element, sorted, geography, entries)
        setMap(instance)
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error(error)
          setLoadError(true)
        }
      }
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      controller.abort()
      instance?.destroy()
      setMap(null)
    }
  }, [sorted, entries])

  useEffect(() => {
    map?.display(heat, numbers)
  }, [map, heat, numbers])

  function show(place) {
    setSelected(place)
    setNumbers(true)
    map.focus(place)
    const { top, bottom } = canvas.current.getBoundingClientRect()
    if (top < 0 || bottom > window.innerHeight) {
      canvas.current.scrollIntoView({ block: 'center' })
    }
  }
  function fit(region) {
    setSelected(null)
    map.fit(region)
  }

  if (!sorted.length) return null
  return (
    <div className="hm">
      <div className="hm-toolbar">
        <label>
          <input
            type="checkbox"
            checked={heat}
            onChange={() => {
              if (heat) setNumbers(true)
              setHeat(!heat)
            }}
          />{' '}
          Heatmap
        </label>
        <label>
          <input
            type="checkbox"
            checked={numbers}
            onChange={() => {
              if (numbers) setHeat(true)
              setNumbers(!numbers)
            }}
          />{' '}
          Zahlen
        </label>
        <div className="hm-actions">
          {map?.hasRuhr && (
            <button type="button" onClick={() => fit(true)}>
              Ruhrgebiet
            </button>
          )}
          <button type="button" disabled={!map} onClick={() => fit(false)}>
            <LocateFixed size={16} /> Alle anzeigen
          </button>
        </div>
      </div>
      <div className="hm-gesture">
        <Hand size={16} aria-hidden="true" />
        Mit zwei Fingern zoomen und bewegen.
      </div>
      <div className="hm-grid">
        <div className="hm-pane">
          <div
            className="hm-map"
            ref={canvas}
            role="region"
            aria-label="Interaktive Karte der Herkunftsorte"
          />
          {!map && (
            <div className="hm-loading" role="status">
              {loadError ? 'Karte konnte nicht geladen werden.' : 'Karte lädt …'}
            </div>
          )}
          {heat && (
            <div className="hm-key">
              Geringe Dichte <span /> Hohe Dichte
            </div>
          )}
        </div>
        <aside aria-label="Herkunftsorte" className="hm-places">
          <label className="hm-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Ort suchen"
              placeholder="Ort suchen …"
            />
          </label>
          <div className="hm-caption" aria-live="polite">
            <span>
              {term && visible.length + ' von '}
              {sorted.length} {sorted.length === 1 ? 'Ort' : term ? 'Orten' : 'Orte'}
            </span>
            <span>{entries ? 'Ortsangaben' : 'Teilnehmende'}</span>
          </div>
          <div className="hm-list">
            {!visible.length && <p>Kein passender Ort gefunden.</p>}
            {visible.map((place) => (
              <button
                type="button"
                className="hm-city"
                key={[place.country, place.city, place.lat, place.lon].join('/')}
                disabled={!map}
                aria-pressed={selected === place}
                onClick={() => show(place)}
              >
                <span>
                  {place.city}
                  {place.country !== 'DE' && <small>{place.country}</small>}
                </span>
                <strong>{place.n}</strong>
                <i style={{ width: (100 * place.n) / sorted[0].n + '%' }} />
              </button>
            ))}
          </div>
        </aside>
      </div>
      <div className="hm-credits">
        <span>Ungefähre Ortsmittelpunkte.{numbers && ' Helle Kreise fassen mehrere Orte zusammen.'}</span>
        <span>
          Leaflet · Natural Earth · GeoNames (CC BY 4.0) · Orte in Deutschland ·{' '}
          <a download="Quellen-und-Lizenzen.txt" href={creditsUrl}>
            Quellen und Lizenzen
          </a>
        </span>
      </div>
    </div>
  )
}
