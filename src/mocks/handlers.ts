import { http, HttpResponse } from 'msw'
import type { Me, Usage } from '../shared/types/api'

// ponytail: the mock session lives in localStorage so it survives reloads; the real API uses a cookie.
const SESSION = 'msw:me'

export const session = {
  get: (): Me | null => JSON.parse(localStorage.getItem(SESSION) ?? 'null'),
  set: (me: Me | null) => (me ? localStorage.setItem(SESSION, JSON.stringify(me)) : localStorage.removeItem(SESSION)),
}

const unauthorized = () => new HttpResponse(null, { status: 401 })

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
]
