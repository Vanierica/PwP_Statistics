import forest from './assets/forest.webp'
import first from './pwp1.json'
import secondEvent from './pwp2.json'
import harbor from './assets/harbor.webp'
import origins from './origins.json'

const second = {
  ...secondEvent,
  participants: origins.reduce((sum, o) => sum + o.n, 0),
  origins,
  standings: [],
}
export const tournaments = [first, second]
export const hasDonations = (t) => t.donation != null || !!t.recipient || !!t.donationPlan?.length
export function donationTotal(events) {
  const donations = events.filter((t) => t.donation != null)
  if (!donations.length) return null
  return donations.reduce((cents, t) => cents + Math.round(t.donation * 100), 0) / 100
}
export const artwork = (t) => (t.id === first.id ? harbor : forest)
export const isPreview = (t) =>
  !t.standings.length && !t.decks?.length && t.matches == null && t.donation == null
export const money = (n) =>
  new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n)
export const date = (t) =>
  new Date(t.date + 'T12:00:00').toLocaleDateString('de-DE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
export const countries = (t) => new Set(t.origins.map((o) => o.country)).size
export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many)

export function download(data, name = data.id + '.json', type = 'application/json') {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
