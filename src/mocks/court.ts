import { delay, http, HttpResponse } from 'msw'
import type { CourtCase, CourtResult, DocketRow, OwnerView, ScriptLine, Side, Split, Summary, VoterStats } from '../shared/types/api'
import { mockArgumentForCourt, setMockCourtCase } from './arguments'

// Mock court in localStorage, seeded with four strangers' cases. Same rules as the API: the split is left out until you
// vote, owners can't vote, one vote each. Mock rules: a case name with either person's real name is refused as identifying,
// and each of your votes also brings in a few stranger votes, so the numbers move.
const STORE = 'msw:court'

interface Stored {
  caseNo: number
  name: string
  topic: string
  source: CourtCase['source']
  messageCount: number | null
  durationMin: number | null
  openedAt: string
  closesAt: string
  votesA: number
  votesB: number
  script: ScriptLine[]
  summary: Summary
  ai: { a: number; b: number; draw: boolean }
  mine: boolean // posted by the mock user
  argumentId?: string
  names?: [string, string]
  yourVote?: Side
  reasons: Record<string, number> // how many voters picked each reason
  shareToken?: string | null
  dailySummary: boolean
  reports: number
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
const inDays = (d: number, from = Date.now()) => new Date(from + d * 86_400_000).toISOString()

const seed = (): Record<number, Stored> => {
  const make = (caseNo: number, name: string, topic: string, source: Stored['source'], count: number, age: number, a: number, b: number,
    summary: [string, string], script: [Side, string][], ai: number): Stored => ({
    caseNo, name, topic, source, messageCount: source === 'Text' ? count : null, durationMin: source === 'Text' ? null : count,
    openedAt: hoursAgo(age), closesAt: inDays(7, Date.parse(hoursAgo(age))), votesA: a, votesB: b,
    script: script.map(([speaker, text]) => ({ speaker, text })),
    summary: { topic: name, positionA: summary[0], positionB: summary[1], outcome: 'unresolved' },
    ai: { a: ai, b: 100 - ai, draw: Math.abs(ai - 50) <= 5 }, mine: false,
    reasons: { onTopic: Math.round((a + b) * 0.09), listening: Math.round((a + b) * 0.38), consistency: Math.round((a + b) * 0.61), respect: Math.round((a + b) * 0.17) },
    dailySummary: true, reports: 0,
  })
  return Object.fromEntries([
    make(412, 'Dinner, again', 'Food', 'Text', 7, 2, 951, 334, ['Wants to pick a place together.', 'Says anything is fine, then turns down every suggestion.'], [
      ['A', 'Asks Partner B what they want for dinner.'], ['B', 'Says anything is fine and lets Partner A choose.'],
      ['A', 'Suggests the Thai place down the street.'], ['B', 'Turns it down: "not feeling noodles."'],
      ['A', 'Suggests Mexican.'], ['B', 'Turns that down too, since they had it on Tuesday.'],
      ['A', 'Points out the "anything is fine" from six minutes ago.']], 81),
    make(401, 'Who forgot the anniversary booking?', 'Plans', 'Text', 31, 26, 402, 556, ['Thought the booking was Partner B\'s job.', 'Says they agreed Partner A would book it.'], [
      ['A', 'Asks why the restaurant has no booking for tonight.'], ['B', 'Says Partner A said they would book it last week.'],
      ['A', 'Says that was about the hotel, not the restaurant.'], ['B', 'Offers to call around for another table.']], 47),
    make(394, 'Christmas at whose parents this year?', 'Family', 'Upload', 18, 72, 2535, 2341, ['Wants Christmas with their family again.', 'Says it is their family\'s turn this year.'], [
      ['A', 'Says their parents already planned for both of them.'], ['B', 'Reminds Partner A that last year was at the same house.'],
      ['A', 'Says the other family lives too far for two days off.'], ['B', 'Suggests splitting: Christmas Eve here, Christmas Day there.']], 52),
    make(390, 'Should the dog sleep in the bed?', 'Home', 'Text', 18, 96, 377, 1263, ['Wants the dog in the bed.', 'Can\'t sleep with the dog in the bed.'], [
      ['A', 'Says the dog cries all night in the hallway.'], ['B', 'Says they woke up five times last night.'],
      ['A', 'Says Partner B is exaggerating, as always.'], ['B', 'Suggests a dog bed next to theirs.']], 31),
  ].map((c) => [c.caseNo, c]))
}

const all = (): Record<number, Stored> => {
  const saved = localStorage.getItem(STORE)
  if (saved) return JSON.parse(saved)
  const s = seed()
  save(s)
  return s
}
const save = (items: Record<number, Stored>) => localStorage.setItem(STORE, JSON.stringify(items))
const put = (c: Stored) => save({ ...all(), [c.caseNo]: c })

const pct = (a: number, b: number) => (a + b === 0 ? 0 : Math.round((100 * a) / (a + b)))
const split = (c: Stored): Split => ({ votesA: c.votesA, votesB: c.votesB, aPct: pct(c.votesA, c.votesB) })
const open = (c: Stored) => Date.parse(c.closesAt) > Date.now() && c.reports < 3
const closeCall = (c: Stored) => c.votesA + c.votesB >= 100 && pct(c.votesA, c.votesB) >= 45 && pct(c.votesA, c.votesB) <= 55
const sideOf = (a: number, b: number): Side | null => (a === b ? null : a > b ? 'A' : 'B')
const aiSide = (c: Stored): Side | null => (c.ai.draw ? null : c.ai.a > c.ai.b ? 'A' : 'B')
const agree = (c: Stored) => (c.votesA + c.votesB === 0 ? null : aiSide(c) ? sideOf(c.votesA, c.votesB) === aiSide(c) : closeCall(c))
const reasons = (c: Stored) => {
  const voters = c.votesA + c.votesB
  return Object.entries(c.reasons).map(([reason, n]) => ({ reason, pct: voters ? Math.round((100 * n) / voters) : 0 })).sort((x, y) => y.pct - x.pct)
}
const stats = (): VoterStats => {
  const voted = Object.values(all()).filter((c) => c.yourVote)
  return {
    votes: voted.length,
    agreedWithCrowd: voted.filter((c) => sideOf(c.votesA, c.votesB) === c.yourVote).length,
    agreedWithAi: voted.filter((c) => aiSide(c) === c.yourVote).length,
  }
}
const owner = (c: Stored, forOwner: boolean): OwnerView => {
  const hours = Math.max(1, Math.ceil((Date.now() - Date.parse(c.openedAt)) / 3_600_000))
  const step = Math.ceil(hours / 48)
  const final = pct(c.votesA, c.votesB)
  const points = Math.ceil(hours / step)
  return {
    caseNo: c.caseNo, name: c.name, topic: c.topic, status: c.reports >= 3 ? 'Hidden' : open(c) ? 'Open' : 'Closed', openedAt: c.openedAt, closesAt: c.closesAt,
    crowd: split(c), lastHour: Math.min(c.votesA + c.votesB, 3), ai: c.ai, agree: agree(c),
    // A made-up path that ends on today's split.
    hourly: Array.from({ length: points }, (_, i) => (c.votesA + c.votesB === 0 ? null : Math.round(final + (50 - final) * Math.max(0, 1 - (i + 1) / points) * 0.6))),
    hoursPerPoint: step, reasons: reasons(c), partnerAName: c.names?.[0] ?? 'Ana', partnerBName: c.names?.[1] ?? 'Leo',
    dailySummary: c.dailySummary, shareToken: forOwner ? (c.shareToken ?? null) : null,
  }
}

const notFound = () => new HttpResponse(null, { status: 404 })
const problem = (status: number, detail: string, extra = {}) => HttpResponse.json({ status, detail, ...extra }, { status })
const loggedIn = () => !!localStorage.getItem('msw:me')

export const courtHandlers = [
  http.get('/api/court/cases', async ({ request }) => {
    await delay(200)
    const q = new URL(request.url).searchParams
    const sort = q.get('sort') ?? 'trending'
    const topic = q.get('topic')
    if (sort === 'unvoted' && !loggedIn()) return problem(401, "Log in to see the cases you haven't voted on.")
    let rows = Object.values(all()).filter((c) => open(c) && (!topic || c.topic === topic))
    if (sort === 'close') rows = rows.filter(closeCall)
    if (sort === 'unvoted') rows = rows.filter((c) => !c.yourVote && !c.mine)
    rows.sort((x, y) => (sort === 'trending' ? y.votesA + y.votesB - (x.votesA + x.votesB) : y.openedAt.localeCompare(x.openedAt)))
    const cursor = Number(q.get('cursor') ?? 0)
    const items = rows.slice(cursor, cursor + 20).map((c): DocketRow => ({
      caseNo: c.caseNo, name: c.name, topic: c.topic, source: c.source, messageCount: c.messageCount, durationMin: c.durationMin,
      openedAt: c.openedAt, closesAt: c.closesAt, votes: c.votesA + c.votesB, closeCall: closeCall(c), yourVote: c.yourVote ?? null,
      split: c.yourVote || c.mine ? split(c) : null, isOwner: c.mine,
    }))
    return HttpResponse.json({ items, nextCursor: cursor + 20 < rows.length ? cursor + 20 : null })
  }),

  http.get('/api/court/cases/:no', async ({ params }) => {
    await delay(150)
    const c = all()[Number(params.no)]
    if (!c || c.reports >= 3) return notFound()
    return HttpResponse.json<CourtCase>({
      caseNo: c.caseNo, name: c.name, topic: c.topic, status: open(c) ? 'Open' : 'Closed', source: c.source, messageCount: c.messageCount,
      durationMin: c.durationMin, openedAt: c.openedAt, closesAt: c.closesAt, votes: c.votesA + c.votesB, script: c.script, summary: c.summary,
      yourVote: c.yourVote ?? null, split: c.yourVote || c.mine || !open(c) ? split(c) : null, isOwner: c.mine,
    })
  }),

  http.post<never, { argumentId: string; name: string; topic: string; days: number; partnerConsent: boolean }>('/api/court/cases', async ({ request }) => {
    await delay(900) // the real API asks Claude to anonymise the copy
    const body = await request.json()
    const arg = mockArgumentForCourt(body.argumentId)
    if (!arg?.verdict || !arg.script || !arg.summary) return problem(409, 'Only an argument with a verdict can go to the court.')
    const name = body.name.trim()
    const found = [arg.speakerAName, arg.speakerBName].filter((n) => new RegExp(`(^|\\W)${n}(\\W|$)`, 'i').test(name))
    if (found.length) return problem(422, `The name could point to you. Take out: ${found.join(', ')}.`, { details: found })
    const items = all()
    const caseNo = Math.max(...Object.keys(items).map(Number)) + 1
    const hide = (t: string) => t.replaceAll(arg.speakerAName, 'Partner A').replaceAll(arg.speakerBName, 'Partner B')
    put({
      caseNo, name, topic: body.topic, source: arg.source, messageCount: arg.messageCount, durationMin: arg.durationSec ? Math.round(arg.durationSec / 60) : null,
      openedAt: new Date().toISOString(), closesAt: inDays(body.days), votesA: 0, votesB: 0,
      script: arg.script.map((l) => ({ ...l, text: hide(l.text) })),
      summary: { ...arg.summary, positionA: hide(arg.summary.positionA), positionB: hide(arg.summary.positionB) },
      ai: arg.verdict.winRate, mine: true, argumentId: arg.id, names: [arg.speakerAName, arg.speakerBName],
      reasons: { onTopic: 0, listening: 0, consistency: 0, respect: 0 }, shareToken: null, dailySummary: true, reports: 0,
    })
    setMockCourtCase(arg.id, caseNo)
    return HttpResponse.json({ caseNo }, { status: 201 })
  }),

  http.post<{ no: string }, { choice: Side; reasons?: string[] }>('/api/court/cases/:no/vote', async ({ params, request }) => {
    await delay(300)
    if (!loggedIn()) return new HttpResponse(null, { status: 401 })
    const c = all()[Number(params.no)]
    if (!c) return notFound()
    if (c.mine) return problem(403, "You can't vote on your own case.")
    if (c.yourVote) return problem(409, "You've already voted on this case. Votes can't be changed.")
    const { choice, reasons: picked = [] } = await request.json()
    const next = { ...c, yourVote: choice, votesA: c.votesA + (choice === 'A' ? 1 : 0), votesB: c.votesB + (choice === 'B' ? 1 : 0), reasons: { ...c.reasons } }
    for (const r of picked) next.reasons[r] = (next.reasons[r] ?? 0) + 1
    put(next)
    return HttpResponse.json(split(next))
  }),

  http.get('/api/court/cases/:no/result', async ({ params }) => {
    await delay(200)
    const items = all()
    const c = items[Number(params.no)]
    if (!c) return notFound()
    if (!c.yourVote && !c.mine && open(c)) return problem(403, 'Vote first: the result unlocks after you vote.')
    const next = Object.values(items).filter((x) => open(x) && !x.yourVote && !x.mine && x.caseNo !== c.caseNo).sort((x, y) => y.openedAt.localeCompare(x.openedAt))[0]
    const loser = aiSide(c) === 'A' ? 'B' : 'A'
    return HttpResponse.json<CourtResult>({
      caseNo: c.caseNo, name: c.name, topic: c.topic, status: open(c) ? 'Open' : 'Closed', crowd: split(c), ai: c.ai, agree: agree(c), reasons: reasons(c),
      keyMoment: { speaker: loser, quote: c.script.find((l) => l.speaker === loser)?.text ?? '', at: '', tag: 'moving_goalposts', reason: 'Changed what they wanted once it was offered.' },
      yourVote: c.yourVote ?? null, record: stats(), next: next ? { caseNo: next.caseNo, name: next.name } : null,
    })
  }),

  http.get('/api/court/me/stats', () => (loggedIn() ? HttpResponse.json(stats()) : new HttpResponse(null, { status: 401 }))),

  http.post('/api/court/cases/:no/report', async ({ params }) => {
    await delay(200)
    const c = all()[Number(params.no)]
    if (!c) return notFound()
    put({ ...c, reports: c.reports + 1 })
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/court/cases/:no/owner', ({ params }) => {
    const c = all()[Number(params.no)]
    return c?.mine ? HttpResponse.json(owner(c, true)) : notFound()
  }),

  http.patch<{ no: string }, { dailySummary?: boolean; sharing?: boolean }>('/api/court/cases/:no/owner', async ({ params, request }) => {
    await delay(200)
    const c = all()[Number(params.no)]
    if (!c?.mine) return notFound()
    const body = await request.json()
    const next = { ...c }
    if (body.dailySummary !== undefined) next.dailySummary = body.dailySummary
    if (body.sharing !== undefined) next.shareToken = body.sharing ? (c.shareToken ?? crypto.randomUUID().replaceAll('-', '')) : null
    put(next)
    return HttpResponse.json(owner(next, true))
  }),

  http.delete('/api/court/cases/:no/owner', async ({ params }) => {
    await delay(300)
    const items = all()
    const c = items[Number(params.no)]
    if (!c?.mine) return notFound()
    delete items[c.caseNo]
    save(items)
    if (c.argumentId) setMockCourtCase(c.argumentId, null)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/court/shared/:token', ({ params }) => {
    const c = Object.values(all()).find((x) => x.shareToken && x.shareToken === params.token)
    return c ? HttpResponse.json(owner(c, false)) : notFound()
  }),
]
