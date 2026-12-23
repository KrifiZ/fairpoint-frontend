import { delay, http, HttpResponse } from 'msw'
import type { Me, NotificationItem, NotificationSettings, NotificationType } from '../shared/types/api'

// Passwords, the login link, notifications and closing the account. Mock rules: the login link isn't emailed,
// it's printed in the browser console; a reset link works for any email; notifications start with a seeded set.
const SESSION = 'msw:me'
const NOTES = 'msw:notifications'
const SETTINGS = 'msw:notification-settings'
const LINKS = 'msw:login-links'

const me = (): Me | null => JSON.parse(localStorage.getItem(SESSION) ?? 'null')
const unauthorized = () => new HttpResponse(null, { status: 401 })
const problem = (status: number, detail: string) => HttpResponse.json({ status, detail }, { status })

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()
const seed = (): NotificationItem[] => {
  const n = (type: NotificationType, title: string, body: string, link: string | null, min: number, read: boolean): NotificationItem =>
    ({ id: crypto.randomUUID(), type, title, body, link, createdAt: ago(min), readAt: read ? ago(min - 1) : null })
  return [
    n('VerdictReady', 'Your verdict is ready', 'Dinner, again', '/arguments', 2, false),
    n('CourtVotes', 'Your case reached 100 votes', '#0412 Dinner, again', '/court/412', 60, false),
    n('Quota', 'That was your last free argument this month', 'They come back on the 1st.', '/pricing', 180, false),
    n('CaseClosed', 'A case you voted on closed', '#0390 Should the dog sleep in the bed?', '/court/390/result', 60 * 26, true),
    n('EmailVerified', 'Email verified', 'Welcome to FairPoint.', null, 60 * 24 * 5, true),
    n('ProcessingFailed', "We couldn't finish your argument", 'Something went wrong on our side.', '/arguments', 60 * 24 * 6, true),
  ]
}
const notes = (): NotificationItem[] => {
  const saved = localStorage.getItem(NOTES)
  if (saved) return JSON.parse(saved)
  const s = seed()
  localStorage.setItem(NOTES, JSON.stringify(s))
  return s
}
const saveNotes = (items: NotificationItem[]) => localStorage.setItem(NOTES, JSON.stringify(items))
const GROUPS: Record<string, NotificationType[]> = {
  verdicts: ['VerdictReady', 'ProcessingFailed'],
  court: ['CourtVotes', 'CaseClosed'],
  account: ['EmailVerified', 'Quota', 'ProActive'],
}

export const accountHandlers = [
  http.post('/api/auth/forgot-password', async () => {
    await delay(400)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post<never, { password: string }>('/api/auth/reset-password', async ({ request }) => {
    await delay(400)
    const { password } = await request.json()
    return password.length < 10 ? problem(400, 'Passwords must be at least 10 characters.') : new HttpResponse(null, { status: 204 })
  }),

  http.post<never, { email: string; returnTo?: string }>('/api/auth/login-link', async ({ request }) => {
    await delay(400)
    const { email, returnTo } = await request.json()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return problem(400, 'Enter a valid email address.')
    const id = crypto.randomUUID()
    localStorage.setItem(LINKS, JSON.stringify({ ...JSON.parse(localStorage.getItem(LINKS) ?? '{}'), [id]: email }))
    console.info(`[mock email] login link: ${location.origin}/login/link?id=${id}&secret=mock&returnTo=${encodeURIComponent(returnTo ?? '/court')}`)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post<never, { id: string }>('/api/auth/login-link/confirm', async ({ request }) => {
    await delay(400)
    const links: Record<string, string> = JSON.parse(localStorage.getItem(LINKS) ?? '{}')
    const { id } = await request.json()
    const email = links[id]
    if (!email) return problem(400, 'This login link has expired or was already used. Ask for a new one.')
    delete links[id]
    localStorage.setItem(LINKS, JSON.stringify(links))
    const user: Me = { id: crypto.randomUUID(), displayName: email.split('@')[0], email, emailVerifiedAt: new Date().toISOString(), plan: 'Free' }
    localStorage.setItem(SESSION, JSON.stringify(user))
    return HttpResponse.json(user)
  }),

  http.get('/api/notifications', async ({ request }) => {
    await delay(150)
    if (!me()) return unauthorized()
    const q = new URL(request.url).searchParams
    const filter = q.get('filter') ?? 'all'
    const cursor = q.get('cursor')
    let items = notes().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const unread = items.filter((n) => !n.readAt).length
    if (filter === 'unread') items = items.filter((n) => !n.readAt)
    else if (GROUPS[filter]) items = items.filter((n) => GROUPS[filter].includes(n.type))
    if (cursor) items = items.filter((n) => n.createdAt < cursor)
    const page = items.slice(0, 20)
    return HttpResponse.json({ items: page, unread, nextCursor: items.length > 20 ? page[19].createdAt : null })
  }),

  http.post('/api/notifications/read-all', () => {
    saveNotes(notes().map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })))
    return new HttpResponse(null, { status: 204 })
  }),

  http.post('/api/notifications/:id/read', ({ params }) => {
    saveNotes(notes().map((n) => (n.id === params.id ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n)))
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/me/notification-settings', () =>
    HttpResponse.json<NotificationSettings>(JSON.parse(localStorage.getItem(SETTINGS) ?? 'null') ?? { verdictReady: true, courtVotes: true, dailySummary: true, productNews: false })),

  http.put<never, NotificationSettings>('/api/me/notification-settings', async ({ request }) => {
    await delay(200)
    const s = await request.json()
    localStorage.setItem(SETTINGS, JSON.stringify(s))
    return HttpResponse.json(s)
  }),

  // Mock rule: Checkout "pays" at once and comes back, as Stripe would after a test card; the portal "cancels".
  http.post('/api/billing/checkout', async () => {
    await delay(500)
    const user = me()
    if (!user) return unauthorized()
    if (user.plan === 'Pro') return problem(409, "You're already Pro. Manage it from your account page.")
    localStorage.setItem(SESSION, JSON.stringify({ ...user, plan: 'Pro' }))
    return HttpResponse.json({ url: '/settings?pro=welcome' })
  }),

  http.post('/api/billing/portal', async () => {
    await delay(500)
    const user = me()
    if (!user) return unauthorized()
    localStorage.setItem(SESSION, JSON.stringify({ ...user, plan: 'Free' }))
    return HttpResponse.json({ url: '/pricing' })
  }),

  http.get('/api/arguments/:id/script.txt', () => {
    if (me()?.plan !== 'Pro') return problem(403, 'Script downloads are part of Pro.')
    return new HttpResponse('Dinner, again\n\nSCRIPT\nLeo: Asks what to eat.\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': 'attachment; filename="fairpoint-dinner-again.txt"' },
    })
  }),

  http.delete('/api/me', async () => {
    await delay(500)
    if (!me()) return unauthorized()
    for (const key of [SESSION, NOTES, SETTINGS, 'msw:arguments']) localStorage.removeItem(key)
    return new HttpResponse(null, { status: 204 })
  }),
]
