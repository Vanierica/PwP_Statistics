import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { createApi } from '../server/api.js'
import template from '../src/turnier-vorlage.json' with { type: 'json' }
import first from '../src/pwp1.json' with { type: 'json' }
import second from '../src/pwp2.json' with { type: 'json' }
import origins from '../src/origins.json' with { type: 'json' }

const tournament = { ...template, id: 'essen', name: 'Pauper Essen' }

async function archive(t, token = 'test-key') {
  const server = createApi({ token, dbPath: ':memory:' }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const url = `http://127.0.0.1:${server.address().port}/tournaments`
  return {
    async read() {
      const response = await fetch(url)
      assert.equal(response.status, 200)
      return response.json()
    },
    put(data, revision, headers = {}) {
      return fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-PwP': 'archive',
          Authorization: 'Bearer test-key',
          ...headers,
        },
        body: JSON.stringify({ data, revision }),
      })
    },
  }
}

test('public reads work while uploads require the archive and a valid key', async (t) => {
  const api = await archive(t)
  assert.equal((await api.put(tournament, 0, { Authorization: '' })).status, 401)
  assert.equal((await api.put(tournament, 0, { Authorization: 'Bearer bad-key!' })).status, 401)
  assert.equal((await api.put(tournament, 0, { 'X-PwP': '' })).status, 403)
  assert.equal((await api.put(tournament, 0, { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
  assert.deepEqual(await api.read(), { enabled: true, locked: true, tournaments: [] })
})

test('production without an upload key is read-only', async (t) => {
  const api = await archive(t, '')
  assert.equal((await api.put(tournament, 0)).status, 403)
  assert.deepEqual(await api.read(), { enabled: false, locked: false, tournaments: [] })
})

test('PwP 1 preserves standings and counts separate origin entries on import', async (t) => {
  const api = await archive(t)
  assert.equal((await api.put({ ...first, originBasis: 'players' }, 0)).status, 400)
  assert.equal((await api.put(first, 0)).status, 200)
  assert.deepEqual((await api.read()).tournaments, [{ data: first, revision: 1 }])
})

test('PwP 2 keeps its donation plan without recording a payment', async (t) => {
  const api = await archive(t)
  const event = { ...second, participants: 132, origins, standings: [] }
  assert.equal((await api.put(event, 0)).status, 200)
  const [{ data }] = (await api.read()).tournaments
  assert.deepEqual(data, event)
  assert.equal(data.donation, undefined)
  assert.equal(data.donationPlan.length, 2)
  for (const change of [{ allocation: '' }, { website: 'javascript:alert(1)' }, { logo: '/invalid.svg' }]) {
    const donationPlan = [{ ...data.donationPlan[0], ...change }]
    assert.equal((await api.put({ ...event, donationPlan }, 1)).status, 400)
  }
})

test('a duplicate creation or stale edit cannot overwrite a newer revision', async (t) => {
  const api = await archive(t)
  const created = await api.put(tournament, 0)
  assert.equal(created.status, 200)
  assert.deepEqual(await created.json(), { revision: 1 })
  const edited = { ...tournament, donation: 1512.5 }
  const updated = await api.put(edited, 1)
  assert.equal(updated.status, 200)
  assert.deepEqual(await updated.json(), { revision: 2 })
  assert.equal((await api.put(tournament, 0)).status, 409)
  assert.equal((await api.put(tournament, 1)).status, 409)
  assert.deepEqual((await api.read()).tournaments, [{ data: edited, revision: 2 }])
})

test('invalid creates and updates leave stored data and revision untouched', async (t) => {
  const api = await archive(t)
  assert.equal((await api.put({ ...tournament, id: 'demo' }, 0)).status, 400)
  assert.equal((await api.put({ ...tournament, participants: 1 }, 0)).status, 400)
  assert.deepEqual((await api.read()).tournaments, [])
  assert.equal((await api.put(tournament, 0)).status, 200)
  for (const change of [
    { games: tournament.matches - 1 },
    { origins: [{ ...tournament.origins[0], n: tournament.participants + 1 }] },
    { website: 'javascript:alert(1)' },
  ]) {
    assert.equal((await api.put({ ...tournament, ...change }, 1)).status, 400)
  }
  assert.deepEqual((await api.read()).tournaments, [{ data: tournament, revision: 1 }])
})
