import L from 'leaflet'
import 'leaflet.markercluster'
import simpleheat from 'simpleheat'

// The supplied offline map contains European country outlines and more detailed
// road, river and locality data for central Europe. No external tiles needed.
function baseLayers(map, layers) {
  const pane = map.createPane('geography')
  pane.style.zIndex = '240'
  pane.style.pointerEvents = 'none'
  const renderer = L.canvas({ pane: 'geography', padding: 0.25 })
  const paints = {
    countries: (p) => ({
      color: '#747296',
      weight: 1.3,
      fillOpacity: 1,
      fillColor: p.code === 'DE' ? '#302f49' : '#26253c',
    }),
    urban: (_, z) => ({ stroke: false, fillColor: '#55516f', fillOpacity: z < 7 ? 0.42 : 0.7 }),
    roads: (p, z) => ({
      color: '#a796b4',
      weight: p.major ? 1.5 : 1,
      opacity: z >= 9 ? 0.48 : p.major && z >= 7 ? 0.25 : 0,
    }),
    lakes: () => ({ stroke: false, fillOpacity: 1, fillColor: '#16324d' }),
    rivers: (p, z) => ({
      color: '#4481ac',
      weight: Math.max(0.7, (z - 6) * (p.major ? 0.56 : 0.3)),
      opacity: p.major ? 0.9 : 0.5,
    }),
    states: () => ({ color: '#8982a4', weight: 1, opacity: 0.7, dashArray: '5 4' }),
  }
  for (const [type, getStyle] of Object.entries(paints)) {
    const style = (feature) => getStyle(feature.properties, map.getZoom())
    const layer = L.geoJSON(layers[type], {
      renderer,
      style,
      interactive: false,
      smoothFactor: 0.45,
    }).addTo(map)
    map.on('zoomend', () => layer.setStyle(style))
  }
}

function countIcon(n, grouped = false) {
  const size = Math.min(51, 26 + Math.sqrt(n) * 3)
  const label = document.createElement('span')
  label.textContent = n
  return L.divIcon({
    className: 'hm-count' + (grouped ? ' hm-group' : ''),
    html: label,
    iconSize: [size, size],
  })
}

const people = (group) => group.getAllChildMarkers().reduce((sum, m) => sum + m.options.people, 0)
const labelNode = (text) => {
  const node = document.createElement('span')
  node.textContent = text
  return node
}

function addCities(origins, entries) {
  const [single, plural] = entries ? ['Angabe', 'Angaben'] : ['Person', 'Personen']
  const cluster = L.markerClusterGroup({
    animate: false,
    showCoverageOnHover: false,
    disableClusteringAtZoom: 11,
    maxClusterRadius: (zoom) => (zoom <= 7 ? 55 : zoom <= 9 ? 47 : 38),
    iconCreateFunction: (group) => countIcon(people(group), true),
  })
  const markers = new Map()
  for (const place of origins) {
    const { city, country, lat, lon, n } = place
    const name = city + ' (' + country + ')'
    const description = name + ' · ' + n + ' ' + (n === 1 ? single : plural)
    const mark = L.marker([lat, lon], {
      icon: countIcon(n),
      title: description,
      people: n,
    })
    mark.bindPopup(labelNode(description))
    cluster.addLayer(mark)
    markers.set(place, mark)
  }
  cluster.on('clustermouseover', ({ layer }) => {
    const text = people(layer) + ' ' + plural + ' aus ' + layer.getChildCount() + ' Orten'
    layer.bindTooltip(labelNode(text), { direction: 'top', offset: [0, -21] }).openTooltip()
  })
  cluster.on('clustermouseout', ({ layer }) => layer.closeTooltip())
  return { markers, cluster }
}

// Reserve space for counts first, then label the busiest places before towns
// in the background. Positions are in CSS pixels, independent of pixel ratio.
function drawLabels(ctx, map, towns, markers, cluster, showNumbers, showHeat) {
  const { x: width, y: height } = map.getSize()
  const zoom = map.getZoom()
  const used = [
    [0, 0, 60, 106],
    [0, height - 33, 110, height],
  ]
  if (showHeat) used.push([width - 264, height - 46, width, height])
  const seen = new Set()
  const labels = []
  for (const [place, marker] of markers) {
    const group = showNumbers ? cluster.getVisibleParent(marker) : marker
    if (!group || seen.has(group)) continue
    seen.add(group)
    const { x, y } = map.latLngToContainerPoint(group.getLatLng())
    if (x < 0 || y < 0 || x >= width || y >= height) continue
    const radius = showNumbers ? group.getElement().offsetWidth / 2 + 3 : 1
    if (showNumbers) used.push([x - radius, y - radius, x + radius, y + radius])
    const name = group === marker ? place.city : place.city + ' +' + (group.getChildCount() - 1)
    labels.push({ x, y, radius, name })
  }

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#17172d'
  ctx.lineWidth = 3
  function write(text, x, y, radius, place) {
    ctx.font = place ? '600 12px system-ui' : '500 11px system-ui'
    ctx.fillStyle = place ? '#faf8ff' : '#b4b1ce'
    const half = ctx.measureText(text).width / 2 + 5
    const dy = radius + 12
    const dx = radius + half
    for (const [cx, cy] of [
      [x, y + dy],
      [x, y - dy],
      [x + dx, y],
      [x - dx, y],
    ]) {
      if (cx < half || cx > width - half || cy < 10 || cy > height - 10) continue
      if (used.some(([l, t, r, b]) => l < cx + half && r > cx - half && t < cy + 10 && b > cy - 10)) continue
      ctx.strokeText(text, cx, cy)
      ctx.fillText(text, cx, cy)
      used.push([cx - half, cy - 10, cx + half, cy + 10])
      return
    }
  }
  const named = new Set()
  for (const { name, x, y, radius } of labels) {
    write(name, x, y, radius, true)
    named.add(name)
  }
  const cutoff = zoom < 6 ? 400000 : zoom < 7 ? 180000 : zoom < 8 ? 90000 : zoom < 10 ? 36000 : 6000
  const view = map.getBounds()
  for (const [name, lat, lon, population] of towns) {
    if (population < cutoff) break
    if (named.has(name) || !view.contains([lat, lon])) continue
    const { x, y } = map.latLngToContainerPoint([lat, lon])
    write(name, x, y, 0, false)
  }
}

export function createOriginMap(container, origins, geography, entries) {
  const bounds = L.latLngBounds(origins.map((d) => [d.lat, d.lon]))
  const region = L.latLngBounds([
    [45, -1],
    [57, 21],
  ]).extend(bounds.pad(0.1))
  const map = L.map(container, {
    minZoom: 0,
    maxZoom: 11,
    zoomSnap: 0.25,
    zoomControl: false,
    attributionControl: false,
    maxBounds: region,
    maxBoundsViscosity: 1,
    zoomAnimation: false,
    fadeAnimation: false,
    scrollWheelZoom: false,
    dragging: !window.matchMedia('(pointer: coarse)').matches,
    preferCanvas: true,
  })
  // Keep one-finger scrolling and Leaflet's two-finger pan/zoom, including
  // on tablets that switch between touch and mouse input.
  function chooseDragMode(event) {
    if (event.pointerType === 'touch') map.dragging.disable()
    else map.dragging.enable()
  }
  container.addEventListener('pointerdown', chooseDragMode, true)
  L.control.zoom({ zoomInTitle: 'Vergrößern', zoomOutTitle: 'Verkleinern' }).addTo(map)
  L.control.scale({ imperial: false, maxWidth: 80 }).addTo(map)
  const ruhr = L.latLngBounds([
    [51.21, 6.53],
    [51.67, 7.77],
  ])
  // Refit the overview on rotation, leaving manual pans and city selections intact.
  let fittedRegion
  map.on('movestart', () => {
    fittedRegion = null
  })
  map.on('resize', () => {
    if (fittedRegion != null) fit(fittedRegion)
  })
  function fit(ruhrOnly = false) {
    map.closePopup()
    map.fitBounds(ruhrOnly ? ruhr : bounds, { padding: [34, 34], maxZoom: ruhrOnly ? 10 : 8 })
    fittedRegion = ruhrOnly
  }
  fit()
  map.setMinZoom(Math.min(map.getZoom(), 4))
  baseLayers(map, geography.layers)
  const { markers, cluster } = addCities(origins, entries)
  const canvas = L.DomUtil.create('canvas', 'hm-overlay', map.getPane('overlayPane'))
  canvas.setAttribute('aria-hidden', 'true')
  const heat = simpleheat(canvas)
    .radius(39, 26)
    .max(12)
    .gradient({ 0.1: '#694bb7', 0.3: '#40e3dd', 0.55: '#f3bd76', 0.8: '#fa66aa', 1: '#ff3980' })
  let showHeat = true
  function draw() {
    const { x, y } = map.getSize()
    if (!x || !y) return
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]))
    canvas.width = x
    canvas.height = y
    if (showHeat) {
      const points = origins.map(({ lat, lon, n }) => {
        const pos = map.latLngToContainerPoint([lat, lon])
        return [pos.x, pos.y, Math.min(n, 12)]
      })
      heat.resize()
      heat.data(points).draw(0.22)
    }
    const ctx = canvas.getContext('2d')
    ctx.globalAlpha = 1
    drawLabels(ctx, map, geography.towns, markers, cluster, map.hasLayer(cluster), showHeat)
  }
  // Wait for Leaflet's cluster positions to settle before placing labels.
  let frame
  function schedule() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  map.on('moveend zoomend', schedule)
  const observer = new ResizeObserver(() => {
    if (!container.clientWidth || !container.clientHeight) return
    map.invalidateSize()
  })
  observer.observe(container)
  return {
    hasRuhr: origins.some((place) => ruhr.contains([place.lat, place.lon])),
    fit,
    display(heatEnabled, countsEnabled) {
      showHeat = heatEnabled
      if (countsEnabled) map.addLayer(cluster)
      else map.removeLayer(cluster)
      schedule()
    },
    focus(place) {
      map.addLayer(cluster)
      map.setView([place.lat, place.lon], map.getMaxZoom())
      markers.get(place).openPopup()
    },
    destroy() {
      observer.disconnect()
      container.removeEventListener('pointerdown', chooseDragMode, true)
      map.off('moveend zoomend', schedule)
      cancelAnimationFrame(frame)
      map.remove()
    },
  }
}
