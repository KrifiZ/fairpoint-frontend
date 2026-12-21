import { api, ApiError } from '../../shared/utils/api/client'

export const MAX_MB = 500
export const MAX_MINUTES = 60
export const ACCEPT = '.mp3,.m4a,.wav,.mp4,.mov,audio/mpeg,audio/mp4,audio/wav,video/mp4,video/quicktime'
const PART = 8 * 1024 * 1024

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Sends the file in 8 MB parts. Each part must start where the server's copy ends, so after a dropped
 * connection it asks the server where that is and carries on from there. Gives up after 5 failures in a row.
 */
export async function uploadFile(id: string, file: File, onProgress: (share: number) => void) {
  let from = 0
  let failures = 0
  while (from < file.size) {
    const to = Math.min(from + PART, file.size) - 1
    try {
      await api(`/arguments/${id}/upload`, {
        method: 'PUT',
        body: file.slice(from, to + 1),
        headers: { 'Content-Range': `bytes ${from}-${to}/${file.size}` },
      })
      from = to + 1
      failures = 0
      onProgress(from / file.size)
    } catch (e) {
      // The server already had a different amount: it says how much, and that is where the next part starts.
      if (e instanceof ApiError && e.status === 409) {
        from = (e.body as unknown as { received: number }).received
        continue
      }
      // A refusal (not audio, too big) won't change on a retry. Network errors and 5xx might.
      if (e instanceof ApiError && e.status < 500 && e.status !== 429) throw e
      if (++failures > 5) throw e
      await sleep(1000 * 2 ** failures)
      from = await api<{ received: number }>(`/arguments/${id}/upload`).then((r) => r.received).catch(() => from)
    }
  }
}

/** Length in minutes as the browser reads it, or null when it can't (the server checks again anyway). */
export function minutesOf(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement(file.type.startsWith('video') ? 'video' : 'audio')
    const url = URL.createObjectURL(file)
    const done = (v: number | null) => {
      URL.revokeObjectURL(url)
      resolve(v)
    }
    el.preload = 'metadata'
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration / 60 : null)
    el.onerror = () => done(null)
    el.src = url
  })
}
