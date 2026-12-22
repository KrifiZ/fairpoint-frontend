import { delay, http, HttpResponse } from 'msw'
import type { ArgumentCreated, ChatMessage, Me, ParsedChat, ProblemDetails, Usage } from '../shared/types/api'
import { argumentHandlers, createMockArgument } from './arguments'
import { courtHandlers } from './court'
import { accountHandlers } from './account'

// ponytail: the mock session lives in localStorage so it survives reloads; the real API uses a cookie.
const SESSION = 'msw:me'

export const session = {
  get: (): Me | null => JSON.parse(localStorage.getItem(SESSION) ?? 'null'),
  set: (me: Me | null) => (me ? localStorage.setItem(SESSION, JSON.stringify(me)) : localStorage.removeItem(SESSION)),
}

const unauthorized = () => new HttpResponse(null, { status: 401 })
const problem = (status: number, detail: string) => HttpResponse.json<ProblemDetails>({ status, detail }, { status })
const user = (email: string, displayName: string, verified: boolean): Me => ({
  id: crypto.randomUUID(),
  displayName,
  email,
  emailVerifiedAt: verified ? new Date().toISOString() : null,
  plan: 'Free',
})

export const handlers = [
  http.get('/api/me', () => {
    const me = session.get()
    return me ? HttpResponse.json(me) : unauthorized()
  }),

  http.get('/api/me/usage', () => {
    const me = session.get()
    if (!me) return unauthorized()
    return HttpResponse.json<Usage>({ used: 1, limit: me.plan === 'Free' ? 3 : null, plan: me.plan })
  }),

  http.post('/api/auth/logout', () => {
    session.set(null)
    return new HttpResponse(null, { status: 204 })
  }),

  // Mock rules: taken@example.com is already registered, locked@example.com is locked out,
  // any other email logs in with a password of 10+ characters, and the code 000000 is wrong.
  http.post<never, { displayName: string; email: string }>('/api/auth/register', async ({ request }) => {
    await delay()
    const { displayName, email } = await request.json()
    if (email === 'taken@example.com') return problem(409, 'That email already has an account.')
    const me = user(email, displayName, false)
    session.set(me)
    return HttpResponse.json(me, { status: 201 })
  }),

  http.post<never, { email: string; password: string }>('/api/auth/login', async ({ request }) => {
    await delay()
    const { email, password } = await request.json()
    if (email === 'locked@example.com') return problem(423, 'Account locked for 15 minutes.')
    if (password.length < 10) return problem(401, 'Wrong email or password.')
    const me = user(email, email.split('@')[0], true)
    session.set(me)
    return HttpResponse.json(me)
  }),

  http.post<never, { code: string }>('/api/auth/verify-email', async ({ request }) => {
    await delay()
    const me = session.get()
    if (!me) return unauthorized()
    if ((await request.json()).code === '000000') return problem(400, "That code doesn't match. 4 tries left.")
    const verified = { ...me, emailVerifiedAt: new Date().toISOString() }
    session.set(verified)
    return HttpResponse.json(verified)
  }),

  http.post('/api/auth/verify-email/resend', async () => {
    await delay()
    return session.get() ? new HttpResponse(null, { status: 204 }) : unauthorized()
  }),

  // Mock rules: "Name: text" lines (with or without a [date] in front) from exactly two names are a chat,
  // anything else comes back as lines to assign, and an empty chat is refused.
  http.post('/api/arguments/parse-chat', async ({ request }) => {
    await delay()
    if (!session.get()) return unauthorized()
    const form = await request.formData()
    const input = form.get('file') ?? form.get('text')
    const text = typeof input === 'string' ? input : input ? await input.text() : ''
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) return problem(400, "We couldn't find any messages in this chat.")
    const named = lines.map((l) => /^(?:\[[^\]]*\]\s*)?([^:]{1,40}):\s(.+)$/.exec(l))
    const senders = [...new Set(named.map((m) => m?.[1].trim()))]
    if (named.every(Boolean) && senders.length === 2) {
      const messages: ChatMessage[] = named.map((m) => ({ sender: m![1].trim(), text: m![2] }))
      return HttpResponse.json<ParsedChat>({ format: 'names', senders: senders as string[], messages })
    }
    return HttpResponse.json<ParsedChat>({ format: 'lines', senders: [], messages: lines.map((text) => ({ sender: null, text })) })
  }),

  http.post('/api/arguments', async ({ request }) => {
    await delay()
    if (!session.get()) return unauthorized()
    const body = (await request.json()) as Parameters<typeof createMockArgument>[0]
    const id = createMockArgument(body)
    return HttpResponse.json<ArgumentCreated>({ id, status: body.source === 'Text' || !body.source ? 'Queued' : 'Uploading' }, { status: 201 })
  }),

  ...argumentHandlers,
  ...courtHandlers,
  ...accountHandlers,

  http.put<never, { email: string }>('/api/auth/email', async ({ request }) => {
    await delay()
    const me = session.get()
    if (!me) return unauthorized()
    const updated = { ...me, email: (await request.json()).email }
    session.set(updated)
    return HttpResponse.json(updated)
  }),
]
