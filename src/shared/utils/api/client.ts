import type { ProblemDetails } from '../../types/api'

export class ApiError extends Error {
  readonly status: number
  readonly body: ProblemDetails | undefined

  constructor(status: number, body?: ProblemDetails) {
    super(body?.detail ?? Object.values(body?.errors ?? {})[0]?.[0] ?? body?.title ?? `Request failed (${status})`)
    this.status = status
    this.body = body
  }
}

type ApiInit = Omit<RequestInit, 'body'> & { json?: unknown; body?: BodyInit }

/** Fetch `/api{path}` with the session cookie. Throws ApiError on a non-2xx answer. */
export async function api<T = void>(path: string, { json, headers, ...init }: ApiInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    ...init,
    headers: json === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
    body: json === undefined ? init.body : JSON.stringify(json),
  })
  const body = res.headers.get('content-type')?.includes('json') ? await res.json() : undefined
  if (!res.ok) throw new ApiError(res.status, body)
  return body as T
}
