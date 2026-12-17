import assert from 'node:assert/strict'
import { test } from 'node:test'
import { top16Cards } from '../src/cardStats.js'
import first from '../src/pwp1.json' with { type: 'json' }

test('Alle 16 Listen von Pauper with Purpose 1 enthalten jeweils 60 + 15 Karten', () => {
  const rows = first.standings.slice(0, 16)
  for (const row of rows) {
    for (const [board, size] of [
      ['mainboard', 60],
      ['sideboard', 15],
    ]) {
      const counts = row[board].split('\n').map((line) => Number(line.match(/^(\d+) .+$/)[1]))
      assert.equal(
        counts.reduce((sum, n) => sum + n, 0),
        size,
        row.name + ' ' + board,
      )
    }
  }
  const { cards, copies, missing, total } = top16Cards(first.standings)
  assert.equal(total, 16)
  assert.deepEqual(missing, [])
  assert.equal(cards.length, 201)
  assert.equal(copies, 1200)
  assert.equal(
    cards.reduce((n, c) => n + c.mainboard, 0),
    960,
  )
  assert.equal(
    cards.reduce((n, c) => n + c.sideboard, 0),
    240,
  )
  assert.deepEqual(
    cards.find((c) => c.name === 'Breath Weapon'),
    {
      name: 'Breath Weapon',
      decks: 3,
      mainboard: 3,
      sideboard: 6,
      copies: 9,
    },
  )
  assert.deepEqual(
    cards.find((c) => c.name === 'Relic of Progenitus'),
    {
      name: 'Relic of Progenitus',
      decks: 6,
      mainboard: 0,
      sideboard: 17,
      copies: 17,
    },
  )
})

test('Mehrere Zeilen und beide Bereiche zählen nur einmal je Deck', () => {
  const { cards, copies } = top16Cards([
    { mainboard: "1 Urza's Mine\r\n2x URZA’S  MINE", sideboard: "1 Urza's Mine" },
    { mainboard: "4 Urza's Mine" },
  ])
  assert.equal(copies, 8)
  assert.deepEqual(cards, [{ name: "Urza's Mine", decks: 2, mainboard: 7, sideboard: 1, copies: 8 }])
})

test('Bei einer fehlenden Liste bleibt Platz 17 ausgeschlossen', () => {
  const standings = Array.from({ length: 16 }, () => ({ mainboard: '1 Forest' }))
  standings[4] = { deckUrl: 'https://example.org/5' }
  standings.push({ mainboard: '2 Island', sideboard: '1 Mountain' })
  const result = top16Cards(standings)
  assert.equal(result.total, 16)
  assert.deepEqual(result.missing, [{ rank: 5, url: 'https://example.org/5' }])
  assert.deepEqual(result.cards, [{ name: 'Forest', decks: 15, mainboard: 15, sideboard: 0, copies: 15 }])
})
