import { php, readArchive } from './archive'
import banner from './assets/valley.webp'
import logo from './assets/wordmark.svg'
import corner from './assets/corner.svg'
import drk from './assets/drk.svg'
import raum58 from './assets/raum-58.svg'
import awo from './assets/awo-essen.svg'
import fairsorger from './assets/fairsorger.svg'
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDownWideNarrow,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  HandHeart,
  Heart,
  MapPin,
  Search,
  Trophy,
  Upload,
  Users,
  X,
  Map as MapIcon,
  Layers,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react'
import { artwork, tournaments, money, date, donationTotal, hasDonations, isPreview, plural } from './format'
import Details from './Details'
import UploadModal from './UploadModal'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/source-serif-4'
import './styles.css'
import './statistics.css'

function Badge({ t }) {
  return (
    <span className="badge">
      <span className="status-dot" />
      {isPreview(t) ? 'Vorschau' : 'Abgeschlossen'}
    </span>
  )
}

function EventCard({ t }) {
  return (
    <a className="event-card" href={'#/turnier/' + t.id}>
      <div className="cover">
        <img alt="" className={t.id === 'pauper-with-purpose-2' ? 'forest' : ''} src={artwork(t)} />
        <Badge t={t} />
      </div>
      <div className="card-body">
        <div className="meta">
          <span>
            <CalendarDays />
            <time dateTime={t.date}>{date(t)}</time>
          </span>
          {t.location && (
            <span>
              <MapPin />
              {t.location}
            </span>
          )}
        </div>
        <h3>{t.name}</h3>
        <div className="card-bottom">
          {t.participants != null ? (
            <span>
              <Users />
              {t.participants} Teilnehmende
            </span>
          ) : (
            t.standings.length > 0 && (
              <span className="card-winner">
                <Trophy />
                {[t.standings[0].name, t.standings[0].deck].filter(Boolean).join(' · ')}
              </span>
            )
          )}
          {t.donation != null ? (
            <span>
              <Heart />
              {money(t.donation)} gespendet
            </span>
          ) : t.origins.length ? (
            <span>
              <MapIcon />
              {plural(t.origins.length, 'Ort', 'Orte')}
            </span>
          ) : t.standings.length > 0 && t.participants == null && t.standings.every((row) => row.deck) ? (
            <span>
              <Layers />
              Top {t.standings.length} ·{' '}
              {plural(new Set(t.standings.map((row) => row.deck)).size, 'Decktyp', 'Decktypen')}
            </span>
          ) : (
            !!t.rounds && (
              <span>
                <Layers />
                {plural(t.rounds, 'Runde', 'Runden')}
              </span>
            )
          )}
          <span className="goto">
            <ArrowRight />
          </span>
        </div>
      </div>
    </a>
  )
}

const archiveBrand = 'Pauper With Purpose'
const archiveName = 'Turnierarchiv'

function Hero({ donations, total }) {
  return (
    <div className="hero">
      <img className="hero-art" alt="" src={banner} fetchPriority="high" />
      <img className="corner top" alt="" src={corner} />
      <img className="corner bottom" alt="" src={corner} />
      <div className="container">
        <div className="eyebrow">
          <span className="flourish" /> Magic: The Gathering <i /> Pauper
        </div>
        {donations ? (
          <h1>Spenden</h1>
        ) : (
          <h1 className="archive-title">
            <span>{archiveBrand} -</span> {archiveName}
          </h1>
        )}
        <p>
          {donations
            ? 'Wen unsere Turniere unterstützen.'
            : 'Ergebnisse, Decklisten und Spenden unserer Turniere.'}
        </p>
        {total != null && (
          <a className="donation-total" href="#/spenden">
            <Heart size={20} aria-hidden="true" />
            <span>
              <strong>{money(total)}</strong> insgesamt gespendet
            </span>
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  )
}

function Archive({ events, term, setTerm, sort, setSort }) {
  const list = events.filter((t) =>
    [t.name, t.location, t.venue, date(t), t.date]
      .join(' ')
      .toLowerCase()
      .includes(term.toLowerCase().trim()),
  )
  if (sort === 'recent') list.reverse()
  if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'de'))
  return (
    <>
      <Hero total={donationTotal(events)} />
      <section className="container archive">
        <div className="tools">
          <h2>
            {term ? 'Suchergebnisse' : 'Alle Turniere'} <span className="count">{list.length}</span>
          </h2>
          <div className="filters">
            <div className="search">
              <Search />
              <input
                aria-label="Turnier suchen"
                enterKeyHint="search"
                placeholder="Turnier suchen …"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
              {term && (
                <button aria-label="Suche löschen" onClick={() => setTerm('')}>
                  <X />
                </button>
              )}
            </div>
            <div className="sort">
              <ArrowDownWideNarrow size={17} />
              <span className="short-sort" aria-hidden="true">
                {{ old: 'Älteste', recent: 'Neueste', name: 'Name A–Z' }[sort]}
              </span>
              <select aria-label="Turniere sortieren" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="old">Älteste zuerst</option>
                <option value="recent">Neueste zuerst</option>
                <option value="name">Name A–Z</option>
              </select>
              <ChevronDown size={16} />
            </div>
          </div>
        </div>
        <div className="event-grid">
          {list.map((t) => (
            <EventCard t={t} key={t.id} />
          ))}
        </div>
        {!list.length && (
          <div className="empty">
            <p>Kein Turnier gefunden.</p>
            <button className="secondary" onClick={() => setTerm('')}>
              Suche zurücksetzen
            </button>
          </div>
        )}
      </section>
    </>
  )
}

const recipientLogos = {
  '/drk.svg': drk,
  '/raum-58.svg': raum58,
  '/awo-essen.svg': awo,
  '/fairsorger.svg': fairsorger,
}

function DonationRow({ entry, amount }) {
  const { recipient, purpose, logo, website } = entry
  const domain = website && new URL(website).hostname
  return (
    <div className="donation">
      {logo ? (
        <img
          src={recipientLogos[logo] ?? logo}
          className={
            logo === '/raum-58.svg' ? 'raum-logo' : logo === '/awo-essen.svg' ? 'awo-logo' : undefined
          }
          referrerPolicy="no-referrer"
          alt={logo === '/awo-essen.svg' ? 'Logo AWO Essen' : recipient ? 'Logo ' + recipient : 'Logo'}
        />
      ) : (
        <HandHeart />
      )}
      <div>
        <strong>{recipient || 'Spenden'}</strong>
        {purpose && <span className="muted">{purpose}</span>}
        {website && (
          <a className="textlink" href={website} target="_blank" rel="noreferrer">
            <span>
              {domain.startsWith('www.') && <span className="domain-prefix">www.</span>}
              {domain.replace(/^www\./, '')}
            </span>
            <ExternalLink size={14} />
          </a>
        )}
      </div>
      {amount && <b>{amount}</b>}
    </div>
  )
}

export function Donation({ t }) {
  return (
    <>
      {(t.donation != null || t.recipient) && (
        <DonationRow entry={t} amount={t.donation != null ? money(t.donation) : null} />
      )}
      {t.donationPlan && (
        <div className="donation-plan">
          {t.donation != null && <p className="muted">Geplante Verteilung</p>}
          {t.donationPlan.map((entry, index) => (
            <DonationRow key={index} entry={entry} amount={entry.allocation} />
          ))}
        </div>
      )}
    </>
  )
}

function Donations({ events }) {
  const records = events.filter(hasDonations)
  const total = donationTotal(events)
  return (
    <>
      <Hero donations />
      <section className="container archive">
        <h2>{total != null ? money(total) + ' insgesamt gespendet' : 'Spendenübersicht'}</h2>
        {!records.length && <p className="muted">Bisher sind keine Spenden eingetragen.</p>}
        {records.map((t) => (
          <article className="panel charity" key={t.id}>
            <div className="charity-header">
              <a href={'#/turnier/' + t.id} className="textlink">
                {t.name} <ArrowRight size={17} />
              </a>
              {t.donationPlan && t.donation == null && <span className="badge">Geplant</span>}
            </div>
            <Donation t={t} />
          </article>
        ))}
      </section>
    </>
  )
}

function App() {
  const [route, setRoute] = useState(location.hash)
  const [modal, show] = useState(false)
  const [term, setTerm] = useState('')
  const [sort, setSort] = useState('old')
  const [store, setStore] = useState({ tournaments: [] })
  const [error, setError] = useState('')
  useEffect(() => {
    function navigate() {
      setRoute(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    readArchive()
      .then((data) => setStore(data))
      .catch(() => setError('Hochgeladene Turniere konnten nicht geladen werden. Bitte lade die Seite neu.'))
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const byId = new Map(tournaments.map((t) => [t.id, t]))
  for (const { data } of store.tournaments) {
    if (data.id !== 'demo') byId.set(data.id, data)
  }
  const events = [...byId.values()].sort((a, b) => a.date.localeCompare(b.date))
  const event = events.find((t) => route === '#/turnier/' + t.id)
  const donations = route === '#/spenden'
  const section = event?.name || (donations ? 'Spenden' : null)
  useEffect(() => {
    document.title = section ? section + ' · Pauper with Purpose' : archiveBrand + ' - ' + archiveName
  }, [section])
  function onSave(data, revision) {
    setStore({
      ...store,
      tournaments: [...store.tournaments.filter((row) => row.data.id !== data.id), { data, revision }],
    })
    setTerm('')
    show(false)
    location.hash = '/turnier/' + data.id
  }
  return (
    <>
      <header className="header">
        <div className="container">
          <a href="#/" className="brand" onClick={() => setTerm('')}>
            <img alt="Pauper with Purpose" src={logo} />
          </a>
          <nav>
            <a href="#/" aria-current={donations ? undefined : 'page'}>
              <Trophy />
              Turniere
            </a>
            <a href="#/spenden" aria-current={donations ? 'page' : undefined}>
              <Heart />
              Spenden
            </a>
          </nav>
          {(!php || store.enabled) && (
            <button className="primary upload" aria-label="Daten hochladen" onClick={() => show(true)}>
              <Upload />
              <span>
                <span>Daten </span>hochladen
              </span>
            </button>
          )}
        </div>
      </header>
      <main>
        {error && (
          <p className="container warning" role="alert">
            {error}
          </p>
        )}
        {event ? (
          <Details
            key={event.id + '/' + (store.tournaments.find((row) => row.data.id === event.id)?.revision ?? 0)}
            t={event}
            Badge={Badge}
            Donation={Donation}
          />
        ) : donations ? (
          <Donations events={events} />
        ) : route.startsWith('#/turnier/') ? (
          <div className="empty">
            {store.enabled == null && !error ? (
              'Turnier wird geladen …'
            ) : (
              <>
                <p>Turnier nicht gefunden.</p>
                <a className="textlink" href="#/">
                  <ArrowLeft />
                  Alle Turniere
                </a>
              </>
            )}
          </div>
        ) : (
          <Archive {...{ events, term, setTerm, sort, setSort }} />
        )}
      </main>
      <footer>
        <div className="container">
          <span className="flourish" />
          Mitspielen. Snacken. Gutes tun.
          <span className="flourish" />
        </div>
      </footer>
      {modal && <UploadModal {...{ store, events, onSave }} close={() => show(false)} />}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
