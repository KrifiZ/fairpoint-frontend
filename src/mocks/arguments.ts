import { delay, http, HttpResponse } from 'msw'
import type { ArgumentDetails, ArgumentListItem, ArgumentStatus, ChatMessage, Verdict } from '../shared/types/api'
import { FINAL } from '../features/arguments/useArgument'

// Mock arguments live in localStorage so a reload keeps them. Each one walks through the statuses
// over about 9 seconds, like the real analysis: queued, writing the script, scoring, done.
// Mock rules: a chat containing "afraid" ends Flagged, like a conversation with threats.
// A chat containing "fail" fails at scoring the first time, and works after a retry.
const STORE = 'msw:arguments'
type Stored = Omit<ArgumentDetails, 'status' | 'script' | 'summary' | 'verdict' | 'safetyFlag' | 'doneAt' | 'canRetry' | 'expectedSec'> & {
  flagged: boolean
  fails?: boolean
}

const all = (): Record<string, Stored> => JSON.parse(localStorage.getItem(STORE) ?? '{}')
const save = (items: Record<string, Stored>) => localStorage.setItem(STORE, JSON.stringify(items))

export function createMockArgument(body: { title?: string; language?: string; emailWhenDone?: boolean; postAfterVerdict?: boolean; messages?: ChatMessage[] }) {
  const messages = body.messages ?? []
  const senders = [...new Set(messages.map((m) => m.sender))]
  const id = crypto.randomUUID()
  save({
    ...all(),
    [id]: {
      id,
      title: body.title?.trim() || null,
      source: 'Text',
      language: body.language ?? 'auto',
      speakerAName: senders[0] ?? 'Speaker 1',
      speakerBName: senders[1] ?? 'Speaker 2',
      messageCount: messages.length,
      durationSec: null,
      emailWhenDone: body.emailWhenDone ?? false,
      postAfterVerdict: body.postAfterVerdict ?? false,
      error: null,
      createdAt: new Date().toISOString(),
      mediaDeletedAt: new Date().toISOString(),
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
  const age = Date.now() - Date.parse(s.createdAt)
  const status: ArgumentStatus =
    age < 3000 ? 'Queued' : age < 6000 ? 'Writing' : s.fails ? 'Failed' : age < 9000 ? 'Scoring' : s.flagged ? 'Flagged' : 'Done'
  const written = status !== 'Queued' && status !== 'Writing'
  return {
    ...s,
    status,
    error: status === 'Failed' ? 'Something went wrong on our side.' : null,
    canRetry: status === 'Failed',
    expectedSec: FINAL.includes(status) ? null : 9,
    script: written ? script : null,
    summary: written
      ? { topic: 'Dinner', positionA: 'Wanted to pick a place together.', positionB: 'Wanted the other to choose, but not those places.', outcome: 'unresolved' }
      : null,
    verdict: status === 'Done' ? verdict : null,
    safetyFlag: status === 'Flagged',
    doneAt: status === 'Done' || status === 'Flagged' ? new Date(Date.parse(s.createdAt) + 9000).toISOString() : null,
  }
}

const notFound = () => new HttpResponse(null, { status: 404 })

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
