import { validate } from './schema'

export const offline = import.meta.env.MODE === 'offline'
export const php = import.meta.env.MODE === 'php'
const endpoint = php ? './api.php' : '/api/tournaments'
const storageKey = 'pauper-with-purpose.tournaments.v1'

export async function readArchive() {
  if (offline) {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
    const tournaments = saved.map((row) => ({ data: validate(row.data), revision: row.revision }))
    return { enabled: true, locked: false, tournaments }
  }
  const response = await fetch(endpoint)
  if (!response.ok) throw new Error('Das Archiv konnte nicht geladen werden.')
  const store = await response.json()
  if (!Array.isArray(store?.tournaments)) throw new Error('Das Archiv konnte nicht geladen werden.')
  if (php && !window.isSecureContext) store.enabled = false
  return store
}

export async function saveEvent({ data, revision, key }) {
  if (offline) {
    const { tournaments } = await readArchive()
    const previous = tournaments.find((row) => row.data.id === data.id)
    if ((previous?.revision ?? 0) !== revision) return { status: 409 }
    const next = [...tournaments.filter((row) => row !== previous), { data, revision: revision + 1 }]
    localStorage.setItem(storageKey, JSON.stringify(next))
    return { status: 200, revision: revision + 1 }
  }
  const headers = { 'Content-Type': 'application/json', 'X-PwP': 'archive' }
  if (key) {
    if (php) headers['X-PwP-Key'] = key
    else headers.Authorization = 'Bearer ' + key
  }
  const response = await fetch(endpoint, {
    method: php ? 'POST' : 'PUT',
    headers,
    body: JSON.stringify({ data, revision }),
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) return { status: response.status }
  return { status: response.status, revision: (await response.json()).revision }
}
