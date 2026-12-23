import { delay, http, HttpResponse } from 'msw'
import type { ArgumentDetails, ArgumentListItem, ArgumentStatus, ChatMessage, Verdict } from '../shared/types/api'
import { FINAL } from '../features/arguments/useArgument'

// Mock arguments live in localStorage so a reload keeps them. Each one walks through the statuses
// over about 9 seconds, like the real analysis: queued, writing the script, scoring, done.
// Mock rules: a chat containing "afraid" ends Flagged, like a conversation with threats.
// A chat containing "fail" fails at scoring the first time, and works after a retry.
// An upload waits in Uploading until its last part arrives, then takes 15 seconds (transcribing, who said what, then as above).
// An upload titled with "drop" loses the connection once, half way, so the client has to resume.
const STORE = 'msw:arguments'
type Stored = Omit<ArgumentDetails, 'status' | 'script' | 'summary' | 'verdict' | 'safetyFlag' | 'doneAt' | 'canRetry' | 'expectedSec' | 'courtCaseNo' | 'chunksReceived' | 'chunksDone'> & {
  chunks?: number[] // live recordings: pieces received
  courtCaseNo?: number | null
  flagged: boolean
  fails?: boolean
  received?: number // uploads: bytes so far; the clock starts at createdAt once the last part is in
  dropped?: boolean
}

const all = (): Record<string, Stored> => JSON.parse(localStorage.getItem(STORE) ?? '{}')
const save = (items: Record<string, Stored>) => localStorage.setItem(STORE, JSON.stringify(items))

export function createMockArgument(body: {
  source?: 'Text' | 'Upload' | 'Record'
  title?: string
  language?: string
  emailWhenDone?: boolean
  postAfterVerdict?: boolean
  messages?: ChatMessage[]
}) {
  const messages = body.messages ?? []
  const senders = [...new Set(messages.map((m) => m.sender))]
  const id = crypto.randomUUID()
  save({
    ...all(),
    [id]: {
      id,
      title: body.title?.trim() || null,
      source: body.source ?? 'Text',
      received: body.source === 'Upload' || body.source === 'Record' ? 0 : undefined,
      chunks: body.source === 'Record' ? [] : undefined,
      language: body.language ?? 'auto',
      speakerAName: senders[0] ?? 'Speaker 1',
      speakerBName: senders[1] ?? 'Speaker 2',
      messageCount: body.source === 'Upload' ? null : messages.length,
      durationSec: body.source === 'Upload' ? 754 : body.source === 'Record' ? 0 : null,
      emailWhenDone: body.emailWhenDone ?? false,
      postAfterVerdict: body.postAfterVerdict ?? false,
      error: null,
      createdAt: new Date().toISOString(),
      mediaDeletedAt: body.source === 'Text' || !body.source ? new Date().toISOString() : null,
      flagged: messages.some((m) => /afraid/i.test(m.text)),
      fails: messages.some((m) => /fail/i.test(m.text)),
    },
  })
  return id
}

const script: ArgumentDetails['script'] = [
  { speaker: 'A', text: 'Asks what they should grab for dinner.' },
  { speaker: 'B', text: 'Says anything is fine and lets the other choose.' },
  { speaker: 'A', text: 'Suggests the Thai place down the street.' },
  { speaker: 'B', text: 'Turns it down: "not feeling noodles."' },
  { speaker: 'A', text: 'Suggests Mexican.' },
  { speaker: 'B', text: 'Turns that down too, since they had it on Tuesday.' },
  { speaker: 'A', text: 'Points out the "anything is fine" from six minutes ago.' },
]

const verdict: Verdict = {
  scores: {
    a: {
      onTopic: { score: 9, reason: 'Stayed on dinner the whole time.' },
      listening: { score: 8, reason: 'Built on each answer with a new option.' },
      consistency: { score: 9, reason: 'Kept the same goal from start to end.' },
      respect: { score: 7, reason: 'The last line was a little sharp.' },
    },
    b: {
      onTopic: { score: 8, reason: 'Stayed on dinner.' },
      listening: { score: 5, reason: 'Asked the other to choose, then turned down each choice.' },
      consistency: { score: 3, reason: 'Said anything was fine, then rejected two options.' },
      respect: { score: 8, reason: 'Calm throughout.' },
    },
  },
  moments: [
    { speaker: 'B', quote: 'Anything is fine, you choose.', at: '18:41', tag: 'names_real_issue', reason: 'Hands over the decision, which sets up the rest.' },
    { speaker: 'B', quote: 'We had that on Tuesday.', at: '18:46', tag: 'moving_goalposts', reason: 'A second option turned down after saying anything was fine.' },
    { speaker: 'A', quote: 'You said "anything" literally six minutes ago.', at: '18:47', tag: 'contradiction', reason: 'Calls out the inconsistency directly. Fair, if a little sharp.' },
  ],
  winRate: { a: 59, b: 41, draw: false },
}

function view(s: Stored): ArgumentDetails {
  // Three seconds a phase; audio is transcribed and labelled first. A failing one fails at scoring.
  const phases: ArgumentStatus[] = s.source === 'Text' ? ['Queued', 'Writing', 'Scoring'] : ['Transcribing', 'Labelling', 'Writing', 'Scoring']
  const phase = phases[Math.floor((Date.now() - Date.parse(s.createdAt)) / 3000)]
  const status: ArgumentStatus =
    s.received !== undefined && s.mediaDeletedAt === null ? 'Uploading'
    : phase && !(s.fails && phase === 'Scoring') ? phase
    : s.fails ? 'Failed' : s.flagged ? 'Flagged' : 'Done'
  const written = !['Uploading', 'Queued', 'Transcribing', 'Labelling', 'Writing'].includes(status)
  return {
    ...s,
    status,
    error: status === 'Failed' ? 'Something went wrong on our side.' : null,
    expectedSec: FINAL.includes(status) ? null : phases.length * 3,
    courtCaseNo: s.courtCaseNo ?? null,
    // Mock rule: the server is one piece behind while recording, then catches up.
    chunksReceived: s.chunks?.length ?? 0,
    chunksDone: Math.max(0, (s.chunks?.length ?? 0) - (status === 'Uploading' ? 1 : 0)),
    canRetry: status === 'Failed' && s.source === 'Text',
    script: written ? script : null,
    summary: written
      ? { topic: 'Dinner', positionA: 'Wanted to pick a place together.', positionB: 'Wanted the other to choose, but not those places.', outcome: 'unresolved' }
      : null,
    verdict: status === 'Done' ? verdict : null,
    safetyFlag: status === 'Flagged',
    doneAt: status === 'Done' || status === 'Flagged' ? new Date(Date.parse(s.createdAt) + phases.length * 3000).toISOString() : null,
  }
}

const notFound = () => new HttpResponse(null, { status: 404 })

/** For the court mocks: a finished argument as the court copies it, and a note that it was posted. */
export function mockArgumentForCourt(id: string) {
  const s = all()[id]
  return s && view(s).status === 'Done' ? view(s) : null
}
export function setMockCourtCase(id: string, caseNo: number | null) {
  const items = all()
  if (items[id]) save({ ...items, [id]: { ...items[id], courtCaseNo: caseNo } })
}

export const argumentHandlers = [
  http.get('/api/arguments', async () => {
    await delay(150)
    const items = Object.values(all())
      .map(view)
      .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
      .map(({ id, title, speakerAName, speakerBName, source, status, createdAt, doneAt }): ArgumentListItem =>
        ({ id, title, speakerAName, speakerBName, source, status, createdAt, doneAt }))
    return HttpResponse.json(items)
  }),

  http.get('/api/arguments/:id', async ({ params }) => {
    await delay(150)
    const s = all()[params.id as string]
    return s ? HttpResponse.json(view(s)) : notFound()
  }),

  http.put<{ id: string }, { speakerAName: string; speakerBName: string }>('/api/arguments/:id/speakers', async ({ params, request }) => {
    await delay()
    const items = all()
    const s = items[params.id]
    if (!s) return notFound()
    const { speakerAName, speakerBName } = await request.json()
    save({ ...items, [params.id]: { ...s, speakerAName: speakerAName.trim(), speakerBName: speakerBName.trim() } })
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/arguments/:id/upload', ({ params }) => {
    const s = all()[params.id as string]
    return s?.received !== undefined && s.mediaDeletedAt === null ? HttpResponse.json({ received: s.received }) : notFound()
  }),

  // Same rules as the API: a part must start where the last one ended.
  http.put('/api/arguments/:id/upload', async ({ params, request }) => {
    await delay(300)
    const items = all()
    const s = items[params.id as string]
    if (s?.received === undefined || s.mediaDeletedAt !== null) return notFound()
    const [, from, to, total] = (request.headers.get('Content-Range') ?? '').match(/bytes (\d+)-(\d+)\/(\d+)/)!.map(Number)
    if (from !== s.received) return HttpResponse.json({ received: s.received }, { status: 409 })
    const received = to + 1
    // Simulated drop: the server keeps the part, but the client never hears back.
    if (s.title?.includes('drop') && !s.dropped && received >= total / 2) {
      save({ ...items, [s.id]: { ...s, received, dropped: true } })
      return HttpResponse.error()
    }
    const done = received === total
    save({ ...items, [s.id]: { ...s, received, ...(done && { createdAt: new Date().toISOString(), mediaDeletedAt: new Date(Date.now() + 6000).toISOString() }) } })
    return HttpResponse.json({ received }, { status: done ? 202 : 200 })
  }),

  // Live recording: pieces in any order, a repeat is ignored; Stop lists any missing, like the API.
  http.post('/api/arguments/:id/chunks/:seq', async ({ params }) => {
    await delay(200)
    const items = all()
    const s = items[params.id as string]
    if (!s?.chunks || s.mediaDeletedAt !== null) return notFound()
    const seq = Number(params.seq)
    if (!s.chunks.includes(seq)) save({ ...items, [s.id]: { ...s, chunks: [...s.chunks, seq] } })
    return HttpResponse.json({ received: s.chunks.length + 1 }, { status: 202 })
  }),

  http.post<{ id: string }, { chunks: number }>('/api/arguments/:id/stop', async ({ params, request }) => {
    await delay(300)
    const items = all()
    const s = items[params.id]
    if (!s?.chunks || s.mediaDeletedAt !== null) return notFound()
    const { chunks } = await request.json()
    const missing = Array.from({ length: chunks }, (_, i) => i).filter((i) => !s.chunks!.includes(i))
    if (missing.length) return HttpResponse.json({ missing }, { status: 409 })
    const now = new Date().toISOString()
    save({ ...items, [s.id]: { ...s, createdAt: now, mediaDeletedAt: now, durationSec: chunks * 30 } })
    return new HttpResponse(null, { status: 202 })
  }),

  // The retry starts the clock again and works this time.
  http.post('/api/arguments/:id/retry', async ({ params }) => {
    await delay()
    const items = all()
    const s = items[params.id as string]
    if (!s) return notFound()
    if (view(s).status !== 'Failed') return HttpResponse.json({ detail: 'Only an argument that failed can be tried again.' }, { status: 409 })
    save({ ...items, [s.id]: { ...s, fails: false, createdAt: new Date().toISOString() } })
    return new HttpResponse(null, { status: 202 })
  }),

  http.delete('/api/arguments/:id', async ({ params }) => {
    await delay()
    const items = all()
    if (!items[params.id as string]) return notFound()
    delete items[params.id as string]
    save(items)
    return new HttpResponse(null, { status: 204 })
  }),
]
