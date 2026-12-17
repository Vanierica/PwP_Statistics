import { z } from 'zod'

const count = z.int().nonnegative().max(10000000)
const percentage = z.number().min(0).max(100)
const label = z.string().trim().min(1).max(140)
const webLink = z.url({ protocol: /^https?$/ })
const logo = z.union([
  z.enum(['/drk.svg', '/raum-58.svg', '/awo-essen.svg', '/fairsorger.svg']),
  z.url({ protocol: /^https$/ }),
])
const plannedDonation = z.strictObject({
  recipient: label,
  allocation: label,
  purpose: label.optional(),
  website: webLink.optional(),
  logo: logo.optional(),
})
const location = z.strictObject({
  city: label,
  country: z.string().regex(/^[A-Z]{2}$/),
  n: count.positive(),
  lat: z.number().min(-85).max(85),
  lon: z.number().min(-180).max(180),
})
const standing = z.strictObject({
  name: label,
  deck: label.optional(),
  rank: z
    .string()
    .regex(/^[1-9]\d{0,6}([–-][1-9]\d{0,6})?$/)
    .optional(),
  deckUrl: webLink.optional(),
  wins: count.optional(),
  losses: count.optional(),
  draws: count.optional(),
  gameWins: count.optional(),
  gameLosses: count.optional(),
  gameDraws: count.optional(),
  omw: percentage.optional(),
  gw: percentage.optional(),
  ogw: percentage.optional(),
  dropped: z.boolean().optional(),
  bye: z.boolean().optional(),
  mainboard: z.string().trim().min(1).max(10000).optional(),
  sideboard: z.string().trim().max(5000).optional(),
})

export const tournamentSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,89}$/),
    name: label,
    date: z.iso.date(),
    location: label.optional(),
    venue: label.optional(),
    participants: count.nullable(),
    report: z.array(z.string().trim().min(1).max(1500)).max(12).optional(),
    sources: z
      .array(z.strictObject({ title: label, url: webLink }))
      .max(30)
      .optional(),
    sourceNote: z.string().trim().min(1).max(1000).optional(),
    men: count.optional(),
    women: count.optional(),
    genderEstimateNote: z.string().trim().min(1).max(1000).optional(),
    rel: label.optional(),
    rounds: count.optional(),
    playoffs: count.optional(),
    donation: z.number().min(0).max(100000000).optional(),
    donationPlan: z.array(plannedDonation).min(1).max(30).optional(),
    recipient: label.optional(),
    logo: logo.optional(),
    website: webLink.optional(),
    matches: count.optional(),
    games: count.optional(),
    origins: z.array(location).default([]),
    originBasis: z.enum(['players', 'entries']).optional(),
    standings: z.array(standing).default([]),
    decks: z.array(z.strictObject({ name: label, count: count.positive() })).optional(),
  })
  .superRefine((t, ctx) => {
    function check(condition, key, message) {
      if (!condition) ctx.addIssue({ code: 'custom', path: [key], message })
    }
    const limit = t.participants ?? Infinity
    check(
      !t.genderEstimateNote || t.men != null || t.women != null,
      'genderEstimateNote',
      'Bitte die geschätzte Anzahl der Männer oder Frauen angeben.',
    )
    check(
      (t.men || 0) + (t.women || 0) <= limit,
      'participants',
      'Die Geschlechterangaben übersteigen die Teilnehmerzahl.',
    )
    check(
      t.originBasis === 'entries' || t.origins.reduce((sum, o) => sum + o.n, 0) <= limit,
      'origins',
      'Zu viele Teilnehmende in der Karte.',
    )
    check(t.standings.length <= limit, 'standings', 'Mehr Platzierungen als Teilnehmende.')
    check(
      t.standings.every((p) => p.deck || !(p.mainboard || p.sideboard || p.deckUrl)),
      'standings',
      'Bitte den Decknamen zur Deckliste ergänzen.',
    )
    check(
      !t.decks || t.decks.reduce((sum, d) => sum + d.count, 0) <= limit,
      'decks',
      'Mehr Decks als Teilnehmende.',
    )
    check(t.games == null || t.matches == null || t.games >= t.matches, 'games', 'Weniger Games als Matches.')
    check(!t.playoffs || t.rounds, 'rounds', 'Bitte auch die Rundenzahl eintragen.')
  })

export function validate(data) {
  const result = tournamentSchema.safeParse(data)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  const detail = issue.code === 'custom' ? issue.message : 'Bitte mit der Vorlage vergleichen.'
  const field = issue.path.join('.') || issue.keys?.join(', ') || 'Turnier'
  throw new Error('Fehlende oder ungültige Angabe für „' + field + '“. ' + detail)
}
