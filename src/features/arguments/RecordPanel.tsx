import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/utils/api/client'
import type { ArgumentCreated } from '../../shared/types/api'
import { FormError } from '../auth/components'
import { useArgument } from './useArgument'
import { MAX_RECORD_MINUTES, askForMicrophone, useRecorder } from './recorder'

export interface RecordOptions {
  title: string
  language: string
  consent: boolean
  emailWhenDone: boolean
  postAfterVerdict: boolean
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** The Record tab: asks for the microphone, makes the argument, records in pieces and hands over to processing. */
export function RecordPanel({ options, blocked }: { options: RecordOptions; blocked: string | null }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const rec = useRecorder()
  const [id, setId] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  // Pieces the server has already turned into text; it takes them in order, one at a time.
  const done = useArgument(id ?? '', !!id).data?.chunksDone ?? 0
  const live = rec.status === 'recording' || rec.status === 'paused' || rec.status === 'finishing'

  const start = async () => {
    rec.setError(null)
    setStarting(true)
    try {
      const stream = await askForMicrophone()
      const created = await api<ArgumentCreated>('/arguments', { method: 'POST', json: { source: 'Record', ...options } })
      qc.invalidateQueries({ queryKey: ['usage'] })
      setId(created.id)
      rec.start(created.id, stream)
    } catch (e) {
      rec.setError((e as Error).message)
    } finally {
      setStarting(false)
    }
  }

  const stop = async () => {
    try {
      const argumentId = await rec.stop()
      navigate(`/arguments/${argumentId}/processing`)
    } catch (e) {
      rec.setStatus('paused')
      rec.setError((e as Error).message)
    }
  }

  // The hour is up: finish as if Stop was pressed.
  useEffect(() => {
    if (rec.capped) void stop()
  })

  // Closing the tab mid-recording loses whatever hasn't been sent.
  useEffect(() => {
    if (!live) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [live])

  const durationOf = (i: number) => (rec.pieces[i + 1]?.at ?? rec.elapsed) - rec.pieces[i].at
  const ready = rec.pieces.slice(0, done).reduce((sum, _, i) => sum + durationOf(i), 0)

  return (
    <section aria-label="Recording" className="card min-w-0 flex-[999_1_560px] overflow-hidden">
      <div className="flex items-center justify-between gap-3 bg-[#EAFBF6] px-5 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          {['#FF6FB5', '#FFD84D', '#5CE1B0'].map((c) => <i key={c} className="size-3 rounded-full" style={{ background: c }} />)}
        </span>
        <span className="font-logo text-sm">recording</span>
        <span className="w-12" />
      </div>
      <div className="flex flex-col items-center gap-7 px-7 py-9">
        <div className="flex items-center gap-3.5" aria-live="off">
          <span className={`size-3.5 rounded-full ${rec.status === 'recording' ? 'bg-[#FF3D9A] motion-safe:animate-pulse' : 'bg-line'}`} aria-hidden="true" />
          <span className="font-display text-[clamp(64px,10vw,120px)] leading-none tracking-[-0.02em]" role="timer" aria-label={`Recorded ${clock(rec.elapsed)}`}>
            {clock(rec.elapsed)}
          </span>
        </div>
        <div aria-hidden="true" className="flex h-30 w-full items-center justify-center gap-1.25">
          {rec.levels.map((l, i) => (
            <div key={i} className="w-2 flex-none rounded-full" style={{ height: `${Math.max(6, l * 100)}%`, background: i % 7 < 4 ? '#3346F0' : '#FF6FB5' }} />
          ))}
        </div>

        {!live ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <button type="button" className="btn btn-go min-h-15 px-8 text-xl" disabled={!!blocked || starting} onClick={start}>
              {starting ? 'Starting…' : 'Start recording'}
            </button>
            <span className="text-sm text-subtle">{blocked ?? `Up to ${MAX_RECORD_MINUTES} minutes. Your browser will ask for the microphone.`}</span>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-3.5">
            {rec.status === 'paused' ? (
              <button type="button" className="btn btn-ghost min-h-13" onClick={rec.resume}>Resume</button>
            ) : (
              <button type="button" className="btn btn-ghost min-h-13" disabled={rec.status !== 'recording'} onClick={rec.pause}>Pause</button>
            )}
            <button type="button" className="btn btn-go min-h-13" disabled={rec.status === 'finishing'} onClick={stop}>
              {rec.status === 'finishing' ? 'Sending the last piece…' : 'Stop and judge'}
            </button>
          </div>
        )}
        <FormError message={rec.error ?? undefined} />

        {rec.pieces.length > 0 && (
          <div className="flex w-full flex-col gap-3 rounded-2xl border-2 border-dashed border-line p-4.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-logo text-xl">Already being transcribed</span>
              <span className="rounded-lg bg-[#FFE0EF] px-3 py-1.25 text-sm font-semibold text-rose">{clock(ready)} of {clock(rec.elapsed)} ready</span>
            </div>
            <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={`30-second pieces, ${done} transcribed`}>
              {rec.pieces.map((p, i) => {
                const state = i < done ? 'DONE' : p.state === 'failed' ? 'RETRY' : p.state === 'sent' ? 'SENT' : 'SENDING'
                return (
                  <li key={p.seq} className={`flex min-w-16 flex-col gap-0.5 rounded-lg px-2.5 py-1.5 text-xs ${
                    state === 'DONE' ? 'bg-brand text-white' : state === 'RETRY' ? 'bg-[#FFE0EF] text-rose' : 'border border-dashed border-[#A99BFF] bg-[#F7F4FF] text-subtle'
                  }`}>
                    <span>{clock(p.at)}</span>
                    <b className="tracking-[0.06em]">{state}</b>
                  </li>
                )
              })}
            </ol>
            <p className="m-0 text-sm leading-normal text-subtle">
              Each 30-second piece is sent off while you keep talking, so the verdict is quicker once you stop. The text stays hidden until then.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
