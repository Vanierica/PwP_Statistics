import React, { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Download, ExternalLink, Search, Trophy } from 'lucide-react'
import { download } from './format'
import { cardKey } from './cardStats'

export function getDecks(t) {
  const decks = new Map()
  for (const { name, count } of t.decks?.length
    ? t.decks
    : t.standings.map(({ deck }) => ({ name: deck, count: 1 }))) {
    if (!name) continue
    decks.set(name, (decks.get(name) || 0) + count)
  }
  return [...decks].sort((a, b) => b[1] - a[1])
}

const colors = [
  '#b693ff',
  '#55ded4',
  '#fa84bd',
  '#ffc476',
  '#6bb8ff',
  '#cff28d',
  '#ef7e7a',
  '#938af2',
  '#49b893',
  '#e6a1fb',
  '#fcde71',
  '#7b99bb',
]
const color = (i) => colors[i] || 'hsl(' + Math.round((i * 137.5) % 360) + ' 65% 62%)'
const percentage = (p) => (p * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' %'
const searchKey = (name) => name.toLowerCase().replace(/[-\s]+/g, '')

export function DeckChart({ decks }) {
  const total = decks.reduce((sum, [, n]) => sum + n, 0)
  const [active, setActive] = useState(null)
  const [query, setQuery] = useState('')
  const term = searchKey(query)
  const matches = decks.map(([name]) => searchKey(name).includes(term))
  const matchedCount = matches.filter(Boolean).length
  const searchable = decks.length > 16
  function highlight(i) {
    return {
      onPointerEnter(event) {
        if (event.pointerType === 'mouse') setActive(i)
      },
      onPointerLeave(event) {
        if (event.pointerType === 'mouse') setActive(null)
      },
      onClick(event) {
        const toggle = event.nativeEvent.pointerType !== 'mouse'
        setActive((previous) => (toggle && previous === i ? null : i))
      },
    }
  }
  const point = (fraction) => [
    100 + 97 * Math.sin(fraction * 2 * Math.PI),
    100 - 97 * Math.cos(fraction * 2 * Math.PI),
  ]
  let start = 0
  return (
    <div className="chart">
      <div className="pie">
        <svg viewBox="0 0 200 200" role="img" aria-label="Anteil der gespielten Decks">
          {decks.map(([label, count], i) => {
            const fraction = count / total
            const end = start + fraction
            const d =
              'M100,100 L' +
              point(start) +
              ' A97 97 0 ' +
              (fraction > 0.5 ? 1 : 0) +
              ' 1 ' +
              point(end) +
              ' Z'
            start = end
            const Shape = fraction === 1 ? 'circle' : 'path'
            return (
              <Shape
                key={label}
                {...(fraction === 1 ? { cx: 100, cy: 100, r: 97 } : { d })}
                stroke="#191523"
                strokeWidth={searchable ? 0.85 : 1.25}
                fill={color(i)}
                opacity={(active == null ? matches[i] : active === i) ? 1 : 0.28}
                {...highlight(i)}
              >
                <title>
                  {label} · {count} ({percentage(fraction)})
                </title>
              </Shape>
            )
          })}
        </svg>
        <p aria-live="polite">
          {active == null
            ? total + ' gespielte Decks'
            : decks[active][0] + ' · ' + decks[active][1] + ' (' + percentage(decks[active][1] / total) + ')'}
        </p>
      </div>
      <div className="legend">
        {searchable && (
          <div className="legend-filter">
            <label className="search">
              <Search />
              <input
                type="search"
                aria-label="Archetyp suchen"
                placeholder="Archetyp suchen …"
                value={query}
                onChange={(event) => {
                  setActive(null)
                  setQuery(event.target.value)
                }}
              />
            </label>
            <span className="muted note" aria-live="polite">
              {matchedCount} von {decks.length}
            </span>
          </div>
        )}
        <div className="legend-rows">
          {decks.map(
            ([name, count], i) =>
              matches[i] && (
                <button
                  key={name}
                  {...highlight(i)}
                  aria-pressed={active === i}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(':focus-visible')) setActive(i)
                  }}
                  onBlur={() => setActive(null)}
                  className={active === i ? 'highlight' : ''}
                >
                  <i style={{ background: color(i) }} />
                  {name}
                  <strong>{count}</strong>
                  <span>{percentage(count / total)}</span>
                </button>
              ),
          )}
          {!matchedCount && <p className="muted note">Kein passender Archetyp.</p>}
        </div>
      </div>
    </div>
  )
}

const formatPercentage = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const rate = (value) =>
  value == null ? (
    '–'
  ) : (
    <>
      {formatPercentage.format(value)}
      <span className="wide-label"> %</span>
    </>
  )
const record = (...values) => (values.every((value) => value != null) ? values.join('–') : '–')

export function Standings({ rows }) {
  const [search, setSearch] = useState('')
  const hasRecord = rows.some((p) => p.wins != null || p.losses != null || p.draws != null)
  const hasGames = rows.some((p) => p.gameWins != null)
  const hasBreakers = rows.some((p) => p.omw != null || p.gw != null || p.ogw != null)
  const hasDecks = rows.some((p) => p.deck)
  const hasGroups = rows.some((p) => /[–-]/.test(p.rank))
  const noByes = rows.every((p) => p.bye === false)
  const hasByes = rows.some((p) => p.bye)
  const views = [
    (hasRecord || hasGames) && ['record', 'Bilanz'],
    (hasDecks || hasByes) && ['deck', hasDecks ? 'Decks' : 'Freilose'],
    hasBreakers && ['rates', 'Quoten'],
  ].filter(Boolean)
  const [view, setView] = useState(views[0]?.[0])
  const term = search.trim().toLocaleLowerCase('de').replaceAll(' ', '')
  const visible = rows
    .map((row, i) => ({ ...row, position: i + 1 }))
    .filter((row) =>
      [row.name, row.deck].some((value) => value?.toLocaleLowerCase('de').replaceAll(' ', '').includes(term)),
    )
  return (
    <>
      <div className="standings-tools">
        <div className="standings-filter">
          <div className="search">
            <Search />
            <input
              type="search"
              placeholder={hasDecks ? 'Name oder Deck' : 'Name suchen'}
              aria-label="Name oder Deck suchen"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="muted note" aria-live="polite">
            {visible.length} von {rows.length}
          </span>
        </div>
        {views.length > 1 && (
          <div className="standings-views" role="group" aria-label="Tabellenansicht">
            {views.map(([key, title]) => (
              <button key={key} aria-pressed={view === key} onClick={() => setView(key)}>
                {title}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="table-scroll standings-scroll" tabIndex={0}>
        <table aria-label="Platzierungen" className="standings" data-view={view}>
          <thead>
            <tr>
              <th aria-label="Platz">
                <span className="wide-label">Platz</span>
                <span className="short-label">#</span>
              </th>
              <th>Name</th>
              {hasRecord && (
                <>
                  <th className="record" aria-label="Punkte">
                    <span className="wide-label">Punkte</span>
                    <span className="short-label">Pkt.</span>
                  </th>
                  <th className="record">Matches</th>
                </>
              )}
              {hasGames && <th className="record">Games</th>}
              {hasDecks && <th className="deck">Deck</th>}
              {hasBreakers && (
                <>
                  <th className="rates" title="Matchgewinnquote der Gegner">
                    OMW%
                  </th>
                  <th className="rates" title="Gamegewinnquote">
                    GW%
                  </th>
                  <th className="rates" title="Gamegewinnquote der Gegner">
                    OGW%
                  </th>
                </>
              )}
              {hasByes && <th className="deck">Freilos</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.position}>
                <td>{p.rank ?? p.position}</td>
                <td>
                  {p.name}
                  {p.dropped && <span className="dropped">Gedroppt</span>}
                </td>
                {hasRecord && (
                  <>
                    <td className="record points">
                      {p.wins != null && p.draws != null ? p.wins * 3 + p.draws : '–'}
                    </td>
                    <td className="record">{record(p.wins, p.losses, p.draws)}</td>
                  </>
                )}
                {hasGames && <td className="record">{record(p.gameWins, p.gameLosses, p.gameDraws)}</td>}
                {hasDecks && (
                  <td className="deck">
                    {p.deckUrl ? (
                      <a href={p.deckUrl} className="textlink" target="_blank" rel="noreferrer">
                        {p.deck} <ExternalLink size={14} />
                      </a>
                    ) : (
                      (p.deck ?? '–')
                    )}
                  </td>
                )}
                {hasBreakers && (
                  <>
                    <td className="rates">{rate(p.omw)}</td>
                    <td className="rates">{rate(p.gw)}</td>
                    <td className="rates">{rate(p.ogw)}</td>
                  </>
                )}
                {hasByes && <td className="deck">{p.bye == null ? '–' : p.bye ? 'Ja' : 'Nein'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="empty">Keine passenden Platzierungen.</p>}
      </div>
      {hasGroups && (
        <p className="muted note">
          Innerhalb der geteilten Plätze gibt die Reihenfolge keine weitere Rangfolge an.
        </p>
      )}
      {hasRecord && (
        <p className="muted note">
          Bilanzen in der Reihenfolge Siege – Niederlagen – Unentschieden.{' '}
          {noByes && 'Es gab keine Freilose.'}
        </p>
      )}
      {hasBreakers && (
        <p className="muted note">
          OMW% = Matchgewinnquote der Gegner · GW% = eigene Gamegewinnquote · OGW% = Gamegewinnquote der
          Gegner
        </p>
      )}
    </>
  )
}

const cardColumns = [
  ['name', 'Karte'],
  ['decks', 'Decks'],
  ['mainboard', 'Hauptdeck'],
  ['sideboard', 'Sideboard'],
  ['copies', 'Gesamt'],
]

export function CardStats({ stats }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState({ key: 'decks', desc: true })
  const scroll = React.useRef(null)
  const term = cardKey(query)
  const cards = stats.cards
    .filter((card) => cardKey(card.name).includes(term))
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name, 'de')
      const diff = sort.key === 'name' ? byName : a[sort.key] - b[sort.key]
      return (sort.desc ? -diff : diff) || b.copies - a.copies || b.decks - a.decks || byName
    })
  const copies = term ? cards.reduce((sum, card) => sum + card.copies, 0) : stats.copies
  const Arrow = sort.desc ? ArrowDown : ArrowUp

  return (
    <div className="card-stats">
      {!!stats.missing.length && (
        <p className="muted note">
          Ohne Kartenliste für {stats.missing.length === 1 ? 'Platz ' : 'die Plätze '}
          {stats.missing.map(({ rank, url }, i) => (
            <React.Fragment key={i}>
              {i > 0 && (i === stats.missing.length - 1 ? ' und ' : ', ')}
              {url ? (
                <a href={url} target="_blank" rel="noreferrer" className="textlink">
                  {rank}
                  <ExternalLink size={13} />
                </a>
              ) : (
                rank
              )}
            </React.Fragment>
          ))}
          .
        </p>
      )}
      {!!stats.cards.length && (
        <>
          <div className="card-tools">
            <div className="search">
              <Search />
              <input
                type="search"
                aria-label="Karte suchen"
                placeholder="Karte suchen …"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  scroll.current.scrollTop = 0
                }}
              />
            </div>
            <p role="status" className="muted note">
              <strong>{cards.length}</strong>{' '}
              {term
                ? 'von ' + stats.cards.length + ' Karten'
                : cards.length === 1
                  ? 'Karte'
                  : 'verschiedene Karten'}
              {' · '}
              <strong>{copies.toLocaleString('de-DE')}</strong> {copies === 1 ? 'Exemplar' : 'Exemplare'}
            </p>
          </div>
          <div className="table-scroll" tabIndex={0} ref={scroll}>
            <table aria-label="Karten der Top 16">
              <thead>
                <tr>
                  {cardColumns.map(([key, label]) => (
                    <th
                      scope="col"
                      key={key}
                      aria-sort={sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined}
                    >
                      <button
                        onClick={() => {
                          setSort({ key, desc: sort.key === key ? !sort.desc : key !== 'name' })
                          scroll.current.scrollTop = 0
                        }}
                      >
                        {label}
                        {sort.key === key && <Arrow size={15} aria-hidden="true" />}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cards.map((card) => (
                  <tr key={card.name}>
                    <td>
                      <span>{card.name}</span>
                      <small className="card-split">
                        <span className="wide-label">
                          {card.mainboard} Hauptdeck · {card.sideboard} Sideboard
                        </span>
                        <span className="short-label">
                          {card.mainboard} Main · {card.sideboard} Side
                        </span>
                      </small>
                    </td>
                    <td>{card.decks}</td>
                    <td>{card.mainboard}</td>
                    <td>{card.sideboard}</td>
                    <td>{card.copies}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!cards.length && <p className="muted note">Keine passende Karte.</p>}
          </div>
          <p className="muted note">
            „Decks“ zählt jedes Deck einmal pro Karte. „Gesamt“ zählt alle Exemplare aus Hauptdeck und
            Sideboard.
          </p>
        </>
      )}
    </div>
  )
}

function Decklist({ p }) {
  const className = p.position <= 8 ? 'decklist top-eight' : 'decklist'
  const row = (
    <>
      <span className="deck-rank">
        {p.position === 1 && <Trophy size={15} aria-hidden="true" />}
        {p.rank}
      </span>
      <b>{p.deck}</b>
      <span>{p.name}</span>
    </>
  )
  if (!p.mainboard) {
    if (!p.deckUrl) return <div className={className + ' deck-row'}>{row}</div>
    return (
      <a href={p.deckUrl} className={className + ' deck-row external-list'} target="_blank" rel="noreferrer">
        {row}
        <ExternalLink size={17} aria-label="Externe Deckliste" />
      </a>
    )
  }
  const count = (list) => list.split('\n').reduce((n, line) => n + (parseInt(line, 10) || 0), 0)
  function save() {
    download(
      p.mainboard + (p.sideboard ? '\n\nSideboard\n' + p.sideboard : ''),
      p.rank + '-' + p.deck + '-' + p.name + '.txt',
      'text/plain',
    )
  }
  return (
    <details className={className} id={'deck-' + p.position}>
      <summary className="deck-row">
        {row}
        <ChevronDown size={18} />
      </summary>
      <div className="cards">
        <div>
          <b>Hauptdeck ({count(p.mainboard)})</b>
          <p>{p.mainboard}</p>
        </div>
        {p.sideboard && (
          <div>
            <b>Sideboard ({count(p.sideboard)})</b>
            <p>{p.sideboard}</p>
          </div>
        )}
      </div>
      <div className="list-actions">
        <button className="textlink" onClick={save}>
          <Download size={16} />
          Deckliste herunterladen
        </button>
        {p.deckUrl && (
          <a className="textlink" rel="noreferrer" target="_blank" href={p.deckUrl}>
            Original ansehen <ExternalLink size={15} />
          </a>
        )}
      </div>
    </details>
  )
}
export function Decklists({ rows }) {
  return rows.map((p) => <Decklist key={p.position} p={p} />)
}
