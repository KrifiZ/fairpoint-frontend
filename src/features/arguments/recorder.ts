import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../../shared/utils/api/client'

export const PIECE_SECONDS = 30
export const MAX_RECORD_MINUTES = 60
const BARS = 40

export type PieceState = 'sending' | 'sent' | 'failed'
export interface Piece {
  seq: number
  state: PieceState
  /** Seconds into the recording where this piece starts. */
  at: number
}
export type RecorderStatus = 'idle' | 'recording' | 'paused' | 'finishing' | 'error'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** What the browser can record into: WebM/Opus in Chrome and Firefox, MP4 in Safari. */
function pickType() {
  for (const t of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']) if (MediaRecorder.isTypeSupported(t)) return t
  return ''
}

/** Asks for the microphone. Done before the argument exists, so a "no" doesn't use up a free argument. */
export async function askForMicrophone(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't record. Try a recent Chrome, Firefox or Safari.")
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  } catch (e) {
    const name = (e as DOMException).name
    if (name === 'NotAllowedError') throw new Error('FairPoint needs the microphone to record. Allow it in the address bar, then try again.', { cause: e })
    if (name === 'NotFoundError') throw new Error('No microphone was found. Plug one in, or use the Upload tab with a recording you already have.', { cause: e })
    throw new Error("The microphone couldn't be started. Close other apps using it, then try again.", { cause: e })
  }
}

/**
 * Records in pieces of about 30 seconds and sends each one as it is finished. The recorder is restarted for every
 * piece, because only the first piece of one long recording carries the file's header; this way each piece is a whole
 * file the server can transcribe on its own. Pieces go one at a time, retried with backoff; Stop sends any that failed,
 * then tells the API how many there were.
 */
export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle')
  const [pieces, setPieces] = useState<Piece[]>([])
  const [elapsed, setElapsed] = useState(0)
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0))
  const [error, setError] = useState<string | null>(null)

  const r = useRef({
    id: '',
    stream: null as MediaStream | null,
    recorder: null as MediaRecorder | null,
    blobs: new Map<number, Blob>(),
    seq: 0,
    pieceStart: 0, // elapsed seconds when the current piece began
    running: false, // a piece is being recorded now (not paused or stopped)
    paused: false,
    queue: Promise.resolve(),
    timer: 0,
    raf: 0,
    audio: null as AudioContext | null,
    lastTick: 0,
    elapsed: 0,
    onPieceDone: null as (() => void) | null,
  })

  const setPiece = (seq: number, state: PieceState) => setPieces((ps) => ps.map((p) => (p.seq === seq ? { ...p, state } : p)))

  const send = useCallback(async (seq: number) => {
    const s = r.current
    for (let attempt = 0; ; attempt++) {
      try {
        await api(`/arguments/${s.id}/chunks/${seq}`, { method: 'POST', body: s.blobs.get(seq) })
        setPiece(seq, 'sent')
        return
      } catch (e) {
        // A refusal won't change on a retry; network errors and 5xx might.
        if ((e instanceof ApiError && e.status < 500 && e.status !== 429) || attempt >= 5) {
          setPiece(seq, 'failed')
          return
        }
        await sleep(1000 * 2 ** attempt)
      }
    }
  }, [])

  const startPiece = useCallback(() => {
    const s = r.current
    const type = pickType()
    const rec = new MediaRecorder(s.stream!, type ? { mimeType: type } : undefined)
    const seq = s.seq++
    const parts: Blob[] = []
    s.pieceStart = s.elapsed
    setPieces((ps) => [...ps, { seq, state: 'sending', at: s.elapsed }])
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data)
    rec.onstop = () => {
      s.blobs.set(seq, new Blob(parts, { type: rec.mimeType }))
      s.queue = s.queue.then(() => send(seq))
      s.onPieceDone?.()
    }
    rec.start()
    s.recorder = rec
    s.running = true
  }, [send])

  /** Ends the current piece; the promise settles once it has been handed to the send queue. */
  const endPiece = () =>
    new Promise<void>((resolve) => {
      const s = r.current
      if (!s.recorder || s.recorder.state === 'inactive') return resolve()
      s.onPieceDone = () => {
        s.onPieceDone = null
        resolve()
      }
      s.running = false
      s.recorder.stop()
    })

  const tick = useCallback(() => {
    const s = r.current
    const now = performance.now()
    if (s.running) s.elapsed += (now - s.lastTick) / 1000
    s.lastTick = now
    setElapsed(Math.floor(s.elapsed))
    if (s.running && s.elapsed - s.pieceStart >= PIECE_SECONDS) {
      // Next piece straight away; the gap is a few milliseconds.
      endPiece().then(() => r.current.stream && !r.current.paused && startPiece())
    }
  }, [startPiece])

  const meter = useCallback((stream: MediaStream) => {
    const s = r.current
    s.audio = new AudioContext()
    const analyser = s.audio.createAnalyser()
    analyser.fftSize = 1024
    s.audio.createMediaStreamSource(stream).connect(analyser)
    const data = new Uint8Array(analyser.fftSize)
    let last = 0
    const loop = (t: number) => {
      s.raf = requestAnimationFrame(loop)
      if (t - last < 100) return
      last = t
      analyser.getByteTimeDomainData(data)
      let sum = 0
      for (const v of data) sum += ((v - 128) / 128) ** 2
      const level = s.running ? Math.min(1, Math.sqrt(sum / data.length) * 4) : 0
      setLevels((ls) => [...ls.slice(1), level])
    }
    s.raf = requestAnimationFrame(loop)
  }, [])

  const release = useCallback(() => {
    const s = r.current
    clearInterval(s.timer)
    cancelAnimationFrame(s.raf)
    // Called on Stop and again when the page goes away, so each part is released once.
    if (s.audio?.state !== 'closed') void s.audio?.close()
    s.audio = null
    s.stream?.getTracks().forEach((t) => t.stop())
    s.stream = null
  }, [])

  /** Starts recording into an argument made for it, with a microphone already granted. */
  const start = useCallback((argumentId: string, stream: MediaStream) => {
    const s = r.current
    Object.assign(s, { id: argumentId, stream, seq: 0, elapsed: 0, lastTick: performance.now() })
    meter(stream)
    startPiece()
    s.timer = window.setInterval(tick, 250)
    setStatus('recording')
  }, [meter, startPiece, tick])

  const pause = useCallback(async () => {
    r.current.paused = true
    await endPiece()
    setStatus('paused')
  }, [])

  const resume = useCallback(() => {
    r.current.paused = false
    r.current.lastTick = performance.now()
    startPiece()
    setStatus('recording')
  }, [startPiece])

  /** Sends the last piece and any that failed, then starts the final pass. Resolves with the argument id. */
  const stop = useCallback(async () => {
    const s = r.current
    setStatus('finishing')
    await endPiece()
    release()
    await s.queue
    for (let round = 0; round < 3; round++) {
      try {
        await api(`/arguments/${s.id}/stop`, { method: 'POST', json: { chunks: s.seq } })
        return s.id
      } catch (e) {
        // The API lists pieces it hasn't got: send those again, then ask once more.
        if (!(e instanceof ApiError && e.status === 409)) throw e
        const missing = (e.body as unknown as { missing: number[] }).missing ?? []
        for (const seq of missing) await send(seq)
      }
    }
    throw new Error("Some pieces of the recording didn't get through. Check your connection and press Stop again.")
  }, [release, send])

  // The hour cap: stop on its own, the same as pressing Stop.
  const capped = status === 'recording' && elapsed >= MAX_RECORD_MINUTES * 60

  useEffect(() => () => release(), [release])

  return { status, setStatus, pieces, elapsed, levels, error, setError, start, pause, resume, stop, capped }
}
