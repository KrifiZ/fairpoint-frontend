import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import { argumentKey, loadError, useArgument } from '../features/arguments/useArgument'
import { Check, FormError, Input } from '../features/auth/components'
import { Cap, Chip } from '../features/court/components'
import { DAYS, TOPICS, courtKey, sourceLabel } from '../features/court/court'

export default function PostCasePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: arg, error } = useArgument(id)
  const [name, setName] = useState('')
  const [topic, setTopic] = useState<string | null>(null)
  const [days, setDays] = useState<number>(7)
  const [consent, setConsent] = useState(false)

  const post = useMutation({
    mutationFn: () =>
      api<{ caseNo: number }>('/court/cases', { method: 'POST', json: { argumentId: id, name, topic, days, partnerConsent: consent } }),
    onSuccess: ({ caseNo }) => {
      qc.invalidateQueries({ queryKey: argumentKey(id) })
      qc.invalidateQueries({ queryKey: courtKey() })
      navigate(`/court/${caseNo}/owner`)
    },
  })

  if (error) return <Wrap><FormError message={loadError(error)} /></Wrap>
  if (!arg) return <Wrap><p className="text-muted">Loading…</p></Wrap>
  if (arg.courtCaseNo) return <Navigate to={`/court/${arg.courtCaseNo}/owner`} replace />
  if (arg.status !== 'Done' || !arg.verdict)
    return (
      <Wrap>
        <FormError message="Only an argument with a verdict can go to the court." />
        <Link to={`/arguments/${id}`} className="font-semibold text-brand">Back to the verdict</Link>
      </Wrap>
    )

  const trimmed = name.trim()
  const why = trimmed.length < 3 ? 'Give the case a name first' : !topic ? 'Pick a topic' : !consent ? 'Your partner needs to agree first' : null

  return (
    <Wrap>
      <Link to={`/arguments/${id}`} className="self-start text-[15px] font-semibold text-brand">← Back to the verdict</Link>
      <header className="flex flex-col gap-3.5">
        <Cap>Take it to the court</Cap>
        <h1 className="m-0 font-display text-[clamp(48px,7vw,92px)] leading-[0.98] font-normal">Name your <span className="hl">case</span>.</h1>
        <p className="m-0 max-w-150 text-lg leading-relaxed text-muted">
          Strangers will read the script and vote on who argued fairer. A good name is short and doesn't give away who you are.
        </p>
      </header>

      <div className="flex flex-wrap items-start gap-9">
        <form
          className="card flex min-w-0 flex-[999_1_520px] flex-col gap-7 p-7"
          onSubmit={(e) => {
            e.preventDefault()
            if (!why) post.mutate()
          }}
        >
          <Step n={1} title="Case name" hint="No names, places or anything that could identify you.">
            <div className="flex flex-col gap-1.5">
              <Input aria-label="Case name" value={name} maxLength={60} placeholder="Dinner, again" onChange={(e) => setName(e.target.value)} />
              <span className="self-end text-xs font-semibold text-subtle">{trimmed.length}/60</span>
            </div>
          </Step>
          <Step n={2} title="Topic">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Topic">
              {TOPICS.map((t) => <Chip key={t} aria-pressed={topic === t} on={topic === t} onClick={() => setTopic(t)}>{t}</Chip>)}
            </div>
          </Step>
          <Step n={3} title="Voting stays open for">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Voting time">
              {DAYS.map((d) => <Chip key={d} aria-pressed={days === d} on={days === d} onClick={() => setDays(d)}>{d} days</Chip>)}
            </div>
          </Step>
          <Step n={4} title="Consent">
            <Check checked={consent} onChange={(e) => setConsent(e.target.checked)}>
              <b>{arg.speakerAName} and {arg.speakerBName} both agreed</b> to this going public. You can remove the case from the court at any time.
            </Check>
          </Step>
          <FormError message={post.error?.message} />
          {why ? (
            <div className="flex min-h-15 items-center justify-center rounded-full border-2 border-dashed border-[#A99BFF] bg-white/60 px-5 text-center font-semibold text-muted">{why}</div>
          ) : (
            <button type="submit" className="btn btn-go min-h-15 w-full justify-center text-xl" disabled={post.isPending}>
              {post.isPending ? 'Checking the case for anything identifying…' : 'Post to the court'}
            </button>
          )}
        </form>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <Cap>How it will look on the docket</Cap>
          <div className="card flex flex-col gap-3 p-5.5">
            <span className="self-start rounded-lg bg-ink px-2.5 py-1 text-xs font-semibold tracking-[0.08em] text-white uppercase">
              Case #0000 · {topic ?? 'Topic'}
            </span>
            <span className="font-display text-2xl leading-tight">{trimmed || 'Your case name'}</span>
            <span className="text-[13px] font-semibold text-subtle">{sourceLabel({ ...arg, durationMin: arg.durationSec && Math.round(arg.durationSec / 60) })} · open {days} days</span>
          </div>
          <dl className="m-0 flex flex-col border-t-2 border-dashed border-line">
            {[[arg.speakerAName, 'A'], [arg.speakerBName, 'B']].map(([n, s]) => (
              <div key={s} className="flex justify-between gap-3 border-b-2 border-dashed border-line px-1 py-3">
                <dt className="font-semibold">{n}</dt>
                <dd className="m-0 text-subtle">shows as Partner {s}</dd>
              </div>
            ))}
          </dl>
          <p className="m-0 text-sm leading-relaxed text-subtle">
            Your verdict stays hidden until people vote. Before posting, FairPoint rewrites the script without names, places or workplaces.
          </p>
        </aside>
      </div>
    </Wrap>
  )
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline gap-3">
        <span className="font-display text-xl text-brand">{n}</span>
        <h2 className="m-0 text-lg font-semibold">{title}</h2>
      </div>
      {hint && <p className="m-0 text-sm text-subtle">{hint}</p>}
      {children}
    </section>
  )
}

function Wrap({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-300 flex-col gap-10 px-4 pt-11 pb-28 sm:px-6">{children}</main>
}
