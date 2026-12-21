import type { ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import type { ArgumentDetails, ArgumentStatus } from '../shared/types/api'
import { FINAL, loadError, useArgument } from '../features/arguments/useArgument'
import { FormError } from '../features/auth/components'

// A step is done once the status has moved past every status in `until`.
type Step = { label: string; sub: string; until: ArgumentStatus[] }

const AUDIO: Step[] = [
  { label: 'Received', sub: 'your recording', until: ['Uploading'] },
  { label: 'Transcribed', sub: 'speech to text', until: ['Queued', 'Transcribing'] },
  { label: 'Who said what', sub: 'two voices', until: ['Labelling'] },
  { label: 'Writing the script', sub: 'condensing each turn', until: ['Writing'] },
  { label: 'Scoring', sub: 'fair arguing', until: ['Scoring'] },
  { label: 'Verdict', sub: 'winner and key moments', until: [] },
]
const TEXT: Step[] = [
  { label: 'Received', sub: 'your chat', until: ['Queued'] },
  { label: 'Writing the script', sub: 'condensing each turn', until: ['Writing'] },
  { label: 'Scoring', sub: 'fair arguing', until: ['Scoring'] },
  { label: 'Verdict', sub: 'winner and key moments', until: [] },
]
const ORDER: ArgumentStatus[] = ['Uploading', 'Queued', 'Transcribing', 'Labelling', 'Writing', 'Scoring', 'Done']

const STEP_STYLE = {
  done: 'bg-brand text-white',
  now: 'border-2 border-dashed border-rose bg-[repeating-linear-gradient(-45deg,#FFC6E8_0_10px,#FFFFFF_10px_20px)] text-rose',
  todo: 'border-[1.5px] border-line bg-white text-[#6F6A9A]',
}

export default function ProcessingPage() {
  const { id = '' } = useParams()
  const { data: arg, error } = useArgument(id)

  if (error)
    return (
      <Wrap>
        <FormError message={loadError(error)} />
        <Link to="/arguments" className="font-semibold text-brand">Back to my arguments</Link>
      </Wrap>
    )
  if (!arg) return <Wrap><p className="text-muted">Loading…</p></Wrap>
  if (FINAL.includes(arg.status)) return <Navigate to={`/arguments/${id}`} replace />

  const steps = arg.source === 'Text' ? TEXT : AUDIO
  const now = ORDER.indexOf(arg.status)
  const done = steps.filter((s) => s.until.length > 0 && s.until.every((u) => ORDER.indexOf(u) < now)).length
  const percent = Math.round((done / steps.length) * 100)
  const name = (s: 'A' | 'B') => (s === 'A' ? arg.speakerAName : arg.speakerBName)

  return (
    <Wrap>
      <div className="flex flex-wrap items-start gap-12">
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4.5 pt-3">
          <span className="self-start rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold tracking-[0.08em] text-white uppercase">
            Case · {arg.title ?? 'Untitled'}
          </span>
          <h1 className="m-0 font-display text-[clamp(48px,6.6vw,88px)] leading-[0.98] font-normal">
            Reading it<br />back to you<span className="text-pink">…</span>
          </h1>
          <p className="m-0 max-w-110 text-[19px] leading-relaxed text-muted">
            We're writing the argument up as a clean script, line by line. The verdict comes after that.
          </p>
          <div className="mt-1.5 flex items-baseline gap-3.5" aria-live="polite">
            <span className="font-display text-[56px] leading-none text-brand">{percent}%</span>
            <span className="text-[15px] font-semibold text-subtle">
              step {Math.min(done + 1, steps.length)} of {steps.length} · {timeLeft(arg)}
            </span>
          </div>
        </div>

        <div className="card min-w-0 flex-[1_1_520px] overflow-hidden">
          <div className="flex items-center justify-between gap-3 bg-[#F7F4FF] px-5.5 py-4">
            <h2 className="m-0 font-display text-xl font-normal">The script, so far</h2>
            <span className="text-[13px] font-semibold text-rose">{arg.script ? `${arg.script.length} lines` : 'writing…'}</span>
          </div>
          {/* ponytail: the API saves the script in one go, so it appears whole; stream lines when that changes. */}
          <ol className="m-0 max-h-85 list-none overflow-y-auto p-0" tabIndex={0} aria-label="Script so far">
            {arg.script
              ? arg.script.map((l, i) => (
                  <li key={i} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-t-[1.5px] border-dashed border-dash px-5.5 py-3.5 leading-normal">
                    <span className="pt-0.75 text-xs font-semibold tracking-[0.08em] uppercase" style={{ color: l.speaker === 'A' ? '#3346F0' : '#B0145F' }}>
                      {name(l.speaker)}
                    </span>
                    <span>{l.text}</span>
                  </li>
                ))
              : [82, 64, 90, 58, 76, 70].map((w, i) => (
                  <li key={i} aria-hidden="true" className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 border-t-[1.5px] border-dashed border-dash px-5.5 py-4">
                    <span className="h-3 rounded-md bg-[#EEEAFB]" />
                    <span className="h-3 rounded-md bg-[#EEEAFB]" style={{ width: `${w}%` }} />
                  </li>
                ))}
          </ol>
        </div>
      </div>

      <ol className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col" aria-label="Progress">
        {steps.map((s, i) => {
          const state = i < done ? 'done' : i === done ? 'now' : 'todo'
          return (
            <li key={s.label} className={`flex min-h-37.5 flex-col justify-between gap-3 rounded-[14px] p-4 ${STEP_STYLE[state]}`}>
              <span className="font-display text-[22px] leading-none">{String(i + 1).padStart(2, '0')}</span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{s.label}</span>
                <span className="text-[13px] opacity-80">{s.sub}</span>
              </span>
              <span className="text-[11px] font-semibold tracking-[0.08em]">{state === 'done' ? 'DONE' : state === 'now' ? 'WORKING' : 'NEXT'}</span>
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-x-12 gap-y-5 border-t-2 border-dashed border-line pt-7">
        {arg.emailWhenDone && <Note>You can close this tab. We'll email you when the verdict is in.</Note>}
        <Note>
          {arg.source === 'Text'
            ? 'The chat text was never stored. Only the script and verdict stay.'
            : 'The recording is deleted the moment this finishes. Only the script and verdict stay.'}
        </Note>
        <Link to="/arguments" className="font-semibold text-brand">Back to my arguments</Link>
      </div>
    </Wrap>
  )
}

// ponytail: one average for the whole run, from recent arguments; a retry counts from the first try, so it shows "almost done".
function timeLeft(arg: ArgumentDetails) {
  if (arg.expectedSec === null) return arg.source === 'Text' ? 'usually under a minute' : 'a few minutes'
  const left = arg.expectedSec - (Date.now() - Date.parse(arg.createdAt)) / 1000
  if (left < 10) return 'almost done'
  return left < 90 ? `about ${Math.ceil(left / 10) * 10} seconds left` : `about ${Math.round(left / 60)} minutes left`
}

function Wrap({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-300 flex-col gap-14 px-4 pt-10 pb-24 sm:px-6">{children}</main>
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 flex flex-[1_1_300px] gap-3 leading-normal text-muted">
      <b className="font-semibold text-rose">—</b>
      {children}
    </p>
  )
}
