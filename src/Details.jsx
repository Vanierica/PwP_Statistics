import corner from './assets/corner.svg'
import React, { lazy, Suspense, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  ChartPie,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  ExternalLink,
  BookOpen,
  Link2,
  List,
  Medal,
  ChartColumn,
  Heart,
  Layers,
  MapPin,
  Map,
  Table2,
  Trophy,
  Users,
} from 'lucide-react'
import { artwork, date, download, money, countries, plural, isPreview, hasDonations } from './format'
import { getDecks, DeckChart, Decklists, Standings, CardStats } from './Results'
import { top16Cards } from './cardStats'
const Heatmap = lazy(() => import('./Heatmap'))

function Overview({ t }) {
  const dropped = t.standings.filter((p) => p.dropped).length
  const complete = t.standings.length === t.participants && t.standings.length > 0
  const byeFree = complete && t.standings.every((p) => p.bye === false)
  function draws(key, count) {
    if (!byeFree || count == null || !t.standings.every((p) => p[key] != null)) return
    const total = t.standings.reduce((sum, p) => sum + p[key], 0)
    if (total % 2 === 0) return total / 2
  }
  const matchDraws = draws('draws', t.matches)
  const gameDraws = draws('gameDraws', t.games)
  const pairCounts = t.participants != null && t.men != null && t.women != null
  const values = [
    ['Teilnehmende', t.participants, complete && dropped ? plural(dropped, 'Drop', 'Drops') : null],
    ['Männer', t.men, t.genderEstimateNote && 'geschätzt'],
    ['Frauen', t.women, t.genderEstimateNote && 'geschätzt'],
    ['Runden', t.rounds, byeFree ? 'Keine Freilose' : null, pairCounts ? 'rounds' : undefined],
    ['Playoffs', t.playoffs ? 'Top ' + t.playoffs : undefined],
    ['Matches', t.matches, matchDraws != null ? matchDraws + ' unentschieden' : null],
    ['Games', t.games, gameDraws != null ? gameDraws + ' unentschieden' : null],
    ['Rule Enforcement Level', t.rel],
  ].filter(([, value]) => value != null)
  return (
    <>
      <dl className={values.length === 6 ? 'metrics metrics-six' : 'metrics'}>
        {values.map(([label, v, detail, className]) => (
          <div key={label} className={className}>
            <dt>{label}</dt>
            <dd>{v}</dd>
            {detail && <dd className="metric-info">{detail}</dd>}
          </div>
        ))}
      </dl>
      {t.genderEstimateNote && (
        <details className="estimate-note note">
          <summary>Grundlage der Schätzung</summary>
          <p>{t.genderEstimateNote}</p>
        </details>
      )}
    </>
  )
}

function Recap({ t, showList }) {
  return (
    <div className="recap">
      <div>
        {t.report.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      {t.standings.length >= 2 && (
        <div className="finalists">
          {t.standings.slice(0, 2).map((player, i) => {
            const Icon = i === 0 ? Trophy : Medal
            return (
              <div key={i}>
                <Icon aria-hidden />
                <div>
                  <span>{player.rank ?? i + 1}. Platz</span>
                  <strong>{player.name}</strong>
                  {player.mainboard ? (
                    <button className="textlink" onClick={() => showList(i)}>
                      {player.deck} <Layers size={15} />
                    </button>
                  ) : (
                    player.deck
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

const listTitle = 'Top16 - Spieler Decks und Decklisten'

function sections(t, Donation, showList) {
  const list = []
  const decks = getDecks(t)
  const participants = t.participants != null && t.participants + ' Teilnehmende'
  const partial = t.participants == null || t.standings.length < t.participants
  const deckTotal = decks.reduce((sum, [, n]) => sum + n, 0)
  const ranking = 'Top ' + t.standings.length
  const rankedDecks =
    !t.decks?.length && deckTotal !== t.participants && t.standings.slice(0, deckTotal).every((p) => p.deck)
  const facts = [participants, t.rounds != null && plural(t.rounds, 'Runde', 'Runden'), t.rel]
    .filter(Boolean)
    .join(' · ')
  if ([t.men, t.women, t.rounds, t.matches, t.games, t.rel].some((v) => v != null))
    list.push(['Turnierübersicht', Users, facts, <Overview t={t} />, true])
  if (t.report?.length)
    list.push(['Turnierrückblick', BookOpen, t.venue ?? '', <Recap t={t} showList={showList} />, true])
  if (hasDonations(t))
    list.push([
      t.donationPlan && t.donation == null ? 'Geplante Spenden' : 'Spenden',
      Heart,
      [
        t.donation != null ? money(t.donation) : null,
        t.donationPlan ? plural(t.donationPlan.length, 'Spendenziel', 'Spendenziele') : t.recipient,
      ]
        .filter(Boolean)
        .join(' · '),
      <Donation t={t} />,
      true,
    ])
  if (decks.length)
    list.push([
      rankedDecks ? 'Deckverteilung · Top ' + deckTotal : 'Deckverteilung',
      ChartPie,
      plural(decks.length, 'Decktyp', 'Decktypen'),
      <>
        {deckTotal !== t.participants && (
          <p className="chart-note muted">
            {rankedDecks
              ? 'Die Anteile beziehen sich nur auf die Top ' + deckTotal + '.'
              : 'Die Anteile beziehen sich auf die erfassten Decks.'}
          </p>
        )}
        <DeckChart decks={decks} />
      </>,
      true,
    ])
  if (t.standings.length) {
    const topDecks = t.standings
      .slice(0, 16)
      .map((row, i) => ({ ...row, position: i + 1, rank: row.rank ?? i + 1 }))
      .filter((p) => p.deck)
    const lists = topDecks.filter((p) => p.mainboard || p.deckUrl)
    const external = lists.filter((p) => !p.mainboard).length
    if (topDecks.length)
      list.push([
        listTitle,
        Trophy,
        lists.length < topDecks.length
          ? plural(topDecks.length, 'Deck', 'Decks') + ' · ' + plural(lists.length, 'Deckliste', 'Decklisten')
          : external
            ? lists.length - external + ' im Archiv · ' + external + ' extern'
            : plural(lists.length, 'Deckliste', 'Decklisten'),
        <>
          {!!external && (
            <p className="muted note">
              Einträge mit dem Pfeil nach rechts oben öffnen die Deckliste auf der Quellseite.
            </p>
          )}
          <Decklists rows={topDecks} />
        </>,
      ])
    list.push([
      partial ? 'Platzierungen · ' + ranking : 'Endtabelle',
      Table2,
      plural(t.standings.length, 'Platzierung', 'Platzierungen'),
      <Standings rows={t.standings} />,
    ])
    const stats = top16Cards(t.standings)
    if (stats.cards.length || lists.length)
      list.push([
        'Kartenhäufigkeit der TOP16 Decks',
        ChartColumn,
        stats.total - stats.missing.length + ' von ' + plural(stats.total, 'Deckliste', 'Decklisten'),
        <CardStats stats={stats} />,
      ])
  }
  if (t.origins.length) {
    const entries = t.originBasis === 'entries'
    const total = t.origins.reduce((sum, p) => sum + p.n, 0)
    const places = [plural(t.origins.length, 'Ort', 'Orte'), plural(countries(t), 'Land', 'Länder')].join(
      ' · ',
    )
    list.push([
      'Herkunft · Heatmap',
      Map,
      entries ? total + ' Ortsangaben · ' + places : places,
      <Suspense fallback={<p>Karte wird geladen …</p>}>
        {entries && (
          <p className="origin-note">
            Die Ortsliste enthält {total} Einträge
            {t.participants != null && <> für ein Turnier mit {t.participants} Teilnehmenden</>}. Die Karte
            zählt jede Ortsangabe einzeln.
          </p>
        )}
        <Heatmap origins={t.origins} entries={entries} />
      </Suspense>,
      isPreview(t),
    ])
  }
  if (t.sources?.length)
    list.push([
      'Quellen',
      Link2,
      plural(t.sources.length, 'Link', 'Links'),
      <div className="references">
        {t.sources.map(({ title, url }, i) => (
          <a key={i} href={url} target="_blank" rel="noreferrer" className="textlink">
            {title} <ExternalLink size={16} />
          </a>
        ))}
        {t.sourceNote && <p className="muted note">{t.sourceNote}</p>}
      </div>,
    ])
  return list
}

export default function Details({ t, Badge, Donation }) {
  const groups = sections(t, Donation, showList)
  const [open, setOpen] = useState(() => groups.filter((g) => g[4]).map((g) => g[0]))
  const allOpen = open.length === groups.length
  function jumpTo(index) {
    const label = groups[index][0]
    if (!open.includes(label)) setOpen([...open, label])
    requestAnimationFrame(() => {
      const panel = document.getElementById('panel-' + index)
      panel?.querySelector('.section-title').focus({ preventScroll: true })
      panel?.scrollIntoView({ block: 'start' })
    })
  }
  function showList(index) {
    if (!open.includes(listTitle)) setOpen([...open, listTitle])
    requestAnimationFrame(() => {
      const list = document.getElementById('deck-' + (index + 1))
      if (!list) return
      list.open = true
      list.querySelector('summary')?.focus({ preventScroll: true })
      list.scrollIntoView({ block: 'start' })
    })
  }
  function toggle(label) {
    setOpen(open.includes(label) ? open.filter((l) => l !== label) : [...open, label])
  }
  return (
    <>
      <div className="event-hero">
        <img className="detail-art" alt="" src={artwork(t)} />
        <img className="corner top" alt="" src={corner} />
        <div className="container">
          <a className="textlink" href="#/">
            <ArrowLeft size={17} />
            Alle Turniere
          </a>
          <div className="event-title">
            <h1>{t.name}</h1>
            <Badge t={t} />
          </div>
          <div className="meta">
            <span>
              <CalendarDays />
              {date(t)}
            </span>
            {(t.location || t.venue) && (
              <span>
                <MapPin />
                {[t.venue, t.location].filter(Boolean).join(', ')}
              </span>
            )}
            {t.participants != null && (
              <span>
                <Users />
                {t.participants} Teilnehmende
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="container statistics">
        <div className="actions">
          {groups.length > 1 && (
            <label className="jump-menu">
              <List size={18} />
              Bereiche
              <ChevronDown size={16} />
              <select aria-label="Zum Bereich springen" value="" onChange={(e) => jumpTo(e.target.value)}>
                <option disabled value="">
                  Zum Bereich springen
                </option>
                {groups.map(([label], i) => (
                  <option key={label} value={i}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="textlink download-event"
            aria-label="Turnierdaten (JSON) herunterladen"
            onClick={() => download(t)}
          >
            <Download size={17} />
            <span>Turnierdaten (JSON)</span>
          </button>
          {groups.length > 1 && (
            <button
              className="textlink"
              onClick={(event) => {
                setOpen(allOpen ? [] : groups.map((g) => g[0]))
                const stats = event.currentTarget.closest('.statistics')
                if (stats.getBoundingClientRect().top < 0) stats.scrollIntoView({ block: 'start' })
              }}
            >
              {allOpen ? <ChevronsDownUp size={18} /> : <ChevronsUpDown size={18} />}
              {allOpen ? 'Alle zuklappen' : 'Alle aufklappen'}
            </button>
          )}
        </div>
        {groups.map(([label, Icon, summary, content], i) => (
          <section className="panel" key={label} id={'panel-' + i}>
            <h2>
              <button
                className="section-title"
                aria-expanded={open.includes(label)}
                aria-controls={'group-' + i}
                onClick={() => toggle(label)}
              >
                <Icon />
                <strong>{label}</strong>
                <span>{summary}</span>
                <ChevronDown />
              </button>
            </h2>
            <div className="section-content" id={'group-' + i} hidden={!open.includes(label)}>
              {content}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
