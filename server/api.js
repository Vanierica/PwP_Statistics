import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { timingSafeEqual } from 'node:crypto'
import { validate } from '../src/schema.js'

export function createApi({ development = false, token = process.env.UPLOAD_TOKEN, dbPath } = {}) {
  const api = express()
  if (!dbPath) mkdirSync('data', { recursive: true })
  const db = new DatabaseSync(dbPath || 'data/tournaments.sqlite')
  db.exec(
    'CREATE TABLE IF NOT EXISTS tournaments (id TEXT PRIMARY KEY, payload TEXT NOT NULL, revision INTEGER NOT NULL)',
  )
  const enabled = Boolean(development || token)
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.get('/tournaments', (_req, res) => {
    const rows = db.prepare('SELECT payload, revision FROM tournaments').all()
    res.json({
      enabled,
      locked: Boolean(token),
      tournaments: rows.map((row) => ({ data: JSON.parse(row.payload), revision: row.revision })),
    })
  })
  api.use((req, res, next) => {
    if (!enabled) return res.status(403).json({ error: 'Der Upload ist auf diesem Server deaktiviert.' })
    if (token) {
      const expected = Buffer.from('Bearer ' + token)
      const supplied = Buffer.from(req.headers.authorization || '')
      if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied))
        return res.status(401).json({ error: 'Der Upload-Schlüssel stimmt nicht.' })
    }
    if (req.get('X-PwP') !== 'archive' || req.get('Sec-Fetch-Site') === 'cross-site')
      return res.status(403).json({ error: 'Bitte direkt über das Turnierarchiv hochladen.' })
    next()
  })
  api.use(express.json({ limit: '2mb' }))
  api.put('/tournaments', (req, res) => {
    let tournament
    try {
      tournament = validate(req.body?.data)
    } catch (error) {
      return res.status(400).json({ error: error.message })
    }
    if (tournament.id === 'demo')
      return res.status(400).json({ error: 'Bitte eine eigene Turnier-ID wählen.' })
    const revision = req.body.revision
    const payload = JSON.stringify(tournament)
    const result =
      revision === 0
        ? db.prepare('INSERT OR IGNORE INTO tournaments VALUES (?, ?, 1)').run(tournament.id, payload)
        : db
            .prepare('UPDATE tournaments SET payload=?, revision=revision+1 WHERE id=? AND revision=?')
            .run(payload, tournament.id, Number(revision))
    if (!result.changes)
      return res.status(409).json({ error: 'Der Eintrag hat sich geändert. Bitte die Seite neu laden.' })
    res.json({ revision: Number(revision) + 1 })
  })
  api.use((err, _req, res, _next) => {
    if (err.status === 413) return res.status(413).json({ error: 'Die Datei ist zu groß.' })
    res.status(400).json({ error: 'Die Daten konnten nicht gespeichert werden.' })
  })
  return api
}
