import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { ArgumentDetails, PersonScores, Speaker } from '../shared/types/api'
import { FINAL, LANGUAGE_NAMES, argumentKey, formatDate, loadError, useArgument } from '../features/arguments/useArgument'
import { TAGS, tagLabel } from '../features/arguments/tags'
import { FormError, Input } from '../features/auth/components'
import { useMe } from '../features/auth/useMe'
import { SplitBar } from '../shared/components/ui/SplitBar'

const A = '#3346F0'
const CRITERIA: [keyof PersonScores, string][] = [
  ['onTopic', 'On topic'],
  ['listening', 'Listening'],
  ['consistency', 'Consistency'],
  ['respect', 'Respect'],
]
const SOURCE: Record<ArgumentDetails['source'], string> = { Text: 'chat', Record: 'recording', Upload: 'upload' }
const OUTCOME = { agreed: 'They agreed.', compromise: 'They met in the middle.', unresolved: 'It stayed unresolved.' }

export default function VerdictPage() {
  const { id = '' } = useParams()
  const { data: arg, error } = useArgument(id)

  if (error)
    return (
      <Page>
        <div className="flex flex-col gap-4">
          <FormError message={loadError(error)} />
          <Link to="/arguments" className="font-semibold text-brand">Back to my arguments</Link>
        </div>
      </Page>
    )
  if (!arg) return <Page><p className="text-muted">Loading…</p></Page>
  if (!FINAL.includes(arg.status)) return <Navigate to={`/arguments/${id}/processing`} replace />

  const name = (s: Speaker) => (s === 'A' ? arg.speakerAName : arg.speakerBName)
  // A flagged conversation gets a short, neutral message and help, not a retelling of what was said.
  const flagged = arg.status === 'Flagged'
  const meta = [
    formatDate(arg.createdAt),
    SOURCE[arg.source],
    arg.messageCount != null && `${arg.messageCount} messages`,
    arg.durationSec != null && `${Math.round(arg.durationSec / 60)} min`,
    LANGUAGE_NAMES[arg.language] ?? arg.language,
    'Private',
  ].filter(Boolean)

  return (
    <Page>
      <section className="flex flex-col gap-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold tracking-[0.08em] text-white uppercase">
            Case · {arg.title ?? arg.summary?.topic ?? 'Untitled'}
          </span>
          <span className="text-sm font-semibold text-subtle">{meta.join(' · ')}</span>
        </div>

        <div className="flex flex-wrap items-start gap-10">
          <div className="relative flex min-w-0 flex-[999_1_560px] flex-col gap-6">
            <Headline arg={arg} name={name} />
            {arg.summary && !flagged && (
              <p className="m-0 max-w-155 text-[19px] leading-relaxed text-muted">
                {arg.summary.positionA} {arg.summary.positionB} <b className="text-ink">{OUTCOME[arg.summary.outcome]}</b>
              </p>
            )}
          </div>
          <Actions arg={arg} />
        </div>

        {arg.verdict && <SplitBar a={arg.verdict.winRate.a} b={arg.verdict.winRate.b} nameA={arg.speakerAName} nameB={arg.speakerBName} />}
      </section>

      {flagged && <SupportResources />}

      {arg.verdict && (
        <>
          <Section title="How it was scored" note="Fair arguing only. We don't check who was right about the facts.">
            <div className="card overflow-x-auto">
              <table className="w-full min-w-170 border-collapse text-left">
                <thead className="bg-[#F7F4FF] text-xs font-semibold tracking-[0.08em] text-subtle uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Criterion</th>
                    <th className="px-3 py-3.5" style={{ color: A }}>{arg.speakerAName}</th>
                    <th className="px-3 py-3.5 text-rose">{arg.speakerBName}</th>
                    <th className="px-6 py-3.5">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {CRITERIA.map(([key, label]) => {
                    const [a, b] = [arg.verdict!.scores.a[key], arg.verdict!.scores.b[key]]
                    return (
                      <tr key={key} className="border-t-[1.5px] border-dashed border-dash align-top">
                        <th scope="row" className="px-6 py-4.5 font-display text-[22px] font-normal">{label}</th>
                        <td className="px-3 py-4.5"><Ticks score={a.score} color={A} /></td>
                        <td className="px-3 py-4.5"><Ticks score={b.score} color="#FF6FB5" /></td>
                        <td className="px-6 py-4.5 text-[15px] leading-normal text-muted">
                          <p className="m-0"><b style={{ color: A }}>{arg.speakerAName}:</b> {a.reason}</p>
                          <p className="m-0 mt-1.5"><b className="text-rose">{arg.speakerBName}:</b> {b.reason}</p>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Section>

          {arg.verdict.moments.length > 0 && (
            <Section title="Moments that decided it">
              <ol className="m-0 flex list-none flex-col gap-6.5 rounded-[22px] border-[1.5px] border-ink/14 bg-[#F6F2FF] bg-[radial-gradient(rgba(59,47,217,0.10)_1.2px,transparent_1.4px)] bg-size-[18px_18px] px-7 py-7.5">
                {arg.verdict.moments.map((m, i) => {
                  const isA = m.speaker === 'A'
                  const good = (TAGS[m.tag]?.effect ?? 0) > 0
                  return (
                    <li key={i} className={`flex flex-col gap-2 ${isA ? 'items-end text-right' : 'items-start'}`}>
                      <span className="text-xs font-semibold tracking-[0.08em] uppercase" style={{ color: isA ? A : '#B0145F' }}>
                        {name(m.speaker)}{m.at && ` · ${m.at}`}
                      </span>
                      <blockquote
                        className={`m-0 max-w-140 px-4 py-3 text-left text-lg leading-snug shadow-[0_1px_2px_rgba(27,20,64,0.15)] ${isA ? 'rounded-[16px_4px_16px_16px] bg-[#DCE1FF]' : 'rounded-[4px_16px_16px_16px] bg-[#FFE0EF]'}`}
                      >
                        {m.quote}
                      </blockquote>
                      <span className={`rounded-full border-[1.5px] bg-white px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] ${good ? 'border-haze text-brand' : 'border-blush text-rose'}`}>
                        {tagLabel(m.tag)}
                      </span>
                      <span className="max-w-130 text-[15px] leading-normal text-muted">{m.reason}</span>
                    </li>
                  )
                })}
              </ol>
            </Section>
          )}
        </>
      )}

      {arg.script && !flagged && (
        <Section title="The script" note="Each turn retold in a line. Filler removed, key lines quoted.">
          <ol className="card m-0 list-none overflow-hidden p-0">
            {arg.script.map((l, i) => (
              <li key={i} className="grid grid-cols-[110px_minmax(0,1fr)] gap-4.5 border-t-[1.5px] border-dashed border-dash px-6 py-3.5 leading-normal first:border-t-0">
                <span className="pt-1 text-xs font-semibold tracking-[0.08em] uppercase" style={{ color: l.speaker === 'A' ? A : '#B0145F' }}>
                  {name(l.speaker)}
                </span>
                <span>{l.text}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}
    </Page>
  )
}

function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-300 flex-col gap-18 px-4 pt-9 pb-28 sm:px-6">{children}</main>
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6.5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="m-0 font-display text-[clamp(34px,4.4vw,52px)] leading-none font-normal">{title}</h2>
        {note && <span className="max-w-105 text-[15px] leading-normal text-subtle">{note}</span>}
      </div>
      {children}
    </section>
  )
}

function Headline({ arg, name }: { arg: ArgumentDetails; name: (s: Speaker) => string }) {
  const big = 'm-0 font-display text-[clamp(56px,8.4vw,116px)] leading-[0.95] font-normal'
  if (arg.status === 'Failed')
    return (
      <>
        <h1 className={big}>We couldn't judge this one<span className="text-pink">.</span></h1>
        <p className="m-0 text-lg text-muted">
          {arg.error ?? 'Something went wrong while analysing it.'} <Link to="/new" className="font-semibold text-brand">Try another argument</Link>
        </p>
      </>
    )
  if (arg.status === 'Flagged' || !arg.verdict) return <h1 className={big}>No score for this one<span className="text-pink">.</span></h1>

  const { a, b, draw } = arg.verdict.winRate
  const winner: Speaker = a >= b ? 'A' : 'B'
  return (
    <>
      <h1 className={big}>
        {draw ? <>A <span className="hl">draw</span></> : <><span className="hl">{name(winner)}</span> argued<br />fairer</>}
        <span className="text-pink">.</span>
      </h1>
      {/* Decoration: the same numbers are in the bar below. */}
      <div aria-hidden="true" className="absolute top-12 right-0 hidden size-42.5 rotate-10 motion-safe:animate-wobble sm:block">
        <svg width="170" height="170" viewBox="-2 -2 104 104" className="absolute inset-0">
          <polygon points="50.0,0.0 58.7,12.0 71.7,5.0 74.3,19.5 89.1,18.8 85.1,33.1 98.7,38.9 89.0,50.0 98.7,61.1 85.1,66.9 89.1,81.2 74.3,80.5 71.7,95.0 58.7,88.0 50.0,100.0 41.3,88.0 28.3,95.0 25.7,80.5 10.9,81.2 14.9,66.9 1.3,61.1 11.0,50.0 1.3,38.9 14.9,33.1 10.9,18.8 25.7,19.5 28.3,5.0 41.3,12.0" fill="#FFF2B8" stroke="#1B1440" strokeWidth="2" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
          <span className="text-[11px] font-semibold tracking-[0.08em]">{draw ? 'TOO CLOSE TO CALL' : 'WIN RATE'}</span>
          <span className="font-display text-[40px] leading-none">{draw ? '=' : `${Math.max(a, b)}%`}</span>
        </div>
      </div>
    </>
  )
}

function Ticks({ score, color }: { score: number; color: string }) {
  return (
    <span className="flex flex-col gap-1.5">
      <span className="grid grid-cols-10 gap-0.75" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <i key={i} className="block h-4 rounded-[3px]" style={{ background: i < score ? color : '#EEEAFB' }} />)}
      </span>
      <span className="text-sm font-semibold">{score}/10</span>
    </span>
  )
}

function Actions({ arg }: { arg: ArgumentDetails }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [renaming, setRenaming] = useState(false)
  const [names, setNames] = useState([arg.speakerAName, arg.speakerBName])

  const rename = useMutation({
    mutationFn: () => api(`/arguments/${arg.id}/speakers`, { method: 'PUT', json: { speakerAName: names[0], speakerBName: names[1] } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: argumentKey(arg.id) })
      setRenaming(false)
    },
  })
  const remove = useMutation({
    mutationFn: () => api(`/arguments/${arg.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: argumentKey(arg.id) })
      qc.invalidateQueries({ queryKey: ['arguments'] })
      navigate('/arguments', { replace: true })
    },
  })
  const retry = useMutation({
    mutationFn: () => api(`/arguments/${arg.id}/retry`, { method: 'POST' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: argumentKey(arg.id) })
      qc.invalidateQueries({ queryKey: ['arguments'] })
      navigate(`/arguments/${arg.id}/processing`)
    },
  })
  const pro = useMe().data?.plan === 'Pro'
  // The API names the file; the browser saves it.
  const download = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/arguments/${arg.id}/script.txt`, { credentials: 'include' })
      if (!res.ok) throw new Error(res.status === 403 ? 'Script downloads are part of Pro.' : "The script couldn't be downloaded. Try again.")
      const name = /filename="?([^";]+)"?/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'fairpoint-script.txt'
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await res.blob()), download: name })
      a.click()
      URL.revokeObjectURL(a.href)
    },
  })
  const row = 'flex w-full cursor-pointer items-center justify-between gap-3 border-t-2 border-dashed border-line px-1 py-3.5 text-left text-base font-semibold'
  const submit = (e: FormEvent) => {
    e.preventDefault()
    rename.mutate()
  }

  return (
    <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
      {arg.canRetry && (
        <>
          <button type="button" className="btn btn-go min-h-16 w-full justify-between text-xl" disabled={retry.isPending} onClick={() => retry.mutate()}>
            {retry.isPending ? 'Starting…' : 'Try again'} <span aria-hidden="true">→</span>
          </button>
          <span className="px-1 pt-2.5 pb-3.5 text-sm leading-normal text-subtle">
            {arg.script ? "The script is already written, so only the verdict runs again." : 'It runs the analysis again from the start.'}
          </span>
          {retry.error && <FormError message={retry.error.message} />}
        </>
      )}
      {arg.status === 'Done' && (
        <>
          <Link to={arg.courtCaseNo ? `/court/${arg.courtCaseNo}/owner` : `/arguments/${arg.id}/court`} className="btn btn-go min-h-16 w-full justify-between text-xl">
            {arg.courtCaseNo ? 'See it in the court' : 'Take it to the court'} <span aria-hidden="true">→</span>
          </Link>
          <span className="px-1 pt-2.5 pb-3.5 text-sm leading-normal text-subtle">
            {arg.courtCaseNo ? 'Live votes and how the split moved.' : 'Strangers vote on who argued fairer. Names become Partner A and Partner B.'}
          </span>
        </>
      )}
      {arg.status === 'Done' && (pro ? (
        <div className={`${row} cursor-default`}>
          <span>Download the script</span>
          <span className="flex gap-3">
            <button type="button" className="cursor-pointer font-semibold text-brand" disabled={download.isPending} onClick={() => download.mutate()}>Text</button>
            <Link to={`/arguments/${arg.id}/print`} target="_blank" className="font-semibold text-brand">PDF</Link>
          </span>
        </div>
      ) : (
        <Link to="/pricing" className={`${row} text-ink`}>
          <span>Download the script</span>
          <span className="font-medium text-subtle">Pro</span>
        </Link>
      ))}
      <FormError message={download.error?.message} />
      {renaming ? (
        <form onSubmit={submit} className="flex flex-col gap-2.5 border-t-2 border-dashed border-line px-1 py-3.5">
          <Input aria-label="Partner A name" value={names[0]} maxLength={100} onChange={(e) => setNames([e.target.value, names[1]])} />
          <Input aria-label="Partner B name" value={names[1]} maxLength={100} onChange={(e) => setNames([names[0], e.target.value])} />
          <FormError message={rename.error?.message} />
          <div className="flex gap-2">
            <button type="submit" className="btn btn-go flex-1" disabled={rename.isPending}>Save</button>
            <button type="button" className="btn btn-ghost flex-1" onClick={() => setRenaming(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={row} onClick={() => setRenaming(true)}>
          <span>Rename people</span>
          <span className="font-medium text-subtle">{arg.speakerAName}, {arg.speakerBName}</span>
        </button>
      )}
      <button
        type="button"
        className={`${row} border-b-2 text-rose`}
        disabled={remove.isPending}
        onClick={() => confirm('Delete this argument, its script and verdict? This cannot be undone.') && remove.mutate()}
      >
        <span>{remove.isPending ? 'Deleting…' : 'Delete argument'}</span>
      </button>
      <FormError message={remove.error?.message} />
      <span className="px-1 pt-3.5 text-[13px] leading-normal text-subtle">
        {arg.source === 'Text' ? 'The chat text was never stored. ' : arg.mediaDeletedAt ? `Recording deleted ${formatDate(arg.mediaDeletedAt)}. ` : ''}
        Script and verdict are kept until you delete them.
      </span>
    </aside>
  )
}

/** Shown instead of a score when the conversation had threats, abuse, coercion or self-harm. */
function SupportResources() {
  // ponytail: one list for everyone; pick it by the user's country once accounts store one.
  return (
    <section className="card flex flex-col gap-4 p-8" aria-labelledby="support">
      <h2 id="support" className="m-0 font-display text-3xl font-normal">This conversation needs more than a score</h2>
      <p className="m-0 max-w-170 text-lg leading-relaxed text-muted">
        We saw signs of threats, abuse, coercion or self-harm, so we don't pick a winner, and it can't be posted to the court. If you feel unsafe, you
        don't have to deal with it alone.
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[17px]">
        <li><b>In danger right now:</b> call <a href="tel:112" className="font-semibold text-brand">112</a></li>
        <li><b>Poland:</b> Niebieska Linia, <a href="tel:800120002" className="font-semibold text-brand">800 120 002</a></li>
        <li><b>Other countries:</b> <a href="https://findahelpline.com" target="_blank" rel="noreferrer" className="font-semibold text-brand">findahelpline.com</a></li>
      </ul>
    </section>
  )
}
