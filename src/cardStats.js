// Compare names without changing the displayed spelling of the first occurrence.
export function cardKey(name) {
  return name.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'").normalize('NFC').toLowerCase()
}

export function top16Cards(standings) {
  const decks = standings.slice(0, 16)
  const cards = new Map()
  const missing = []
  let copies = 0

  decks.forEach((deck, index) => {
    // One card may have multiple lines and may be in both parts of the same deck.
    const seen = new Set()
    for (const board of ['mainboard', 'sideboard']) {
      if (!deck[board]) continue
      for (const line of deck[board].split(/\r?\n/)) {
        const match = line.trim().match(/^(\d+)x?\s+(.+)$/i)
        if (!match) continue
        const quantity = Number(match[1])
        if (!Number.isSafeInteger(quantity) || quantity <= 0) continue
        const name = match[2].replace(/\s+/g, ' ')
        const key = cardKey(name)
        const card = cards.get(key) ?? { name, decks: 0, mainboard: 0, sideboard: 0, copies: 0 }
        card[board] += quantity
        card.copies += quantity
        copies += quantity
        if (!seen.has(key)) card.decks++
        seen.add(key)
        cards.set(key, card)
      }
    }
    if (!seen.size) missing.push({ rank: deck.rank ?? index + 1, url: deck.deckUrl })
  })
  return { cards: [...cards.values()], copies, missing, total: decks.length }
}
