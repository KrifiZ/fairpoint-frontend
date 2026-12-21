import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../shared/utils/api/client'
import type { OwnerView } from '../shared/types/api'
import { FormError } from '../features/auth/components'
import { Cap, ReasonBars } from '../features/court/components'
import { caseLabel, courtKey, timeLeft } from '../features/court/court'

/** The owner's live page for their case, and the same page read-only for the partner through the share link. */
export default function CourtOwnerPage({ shared = false }: { shared?: boolean }) {
  const { no, token } = useParams()
  const path = shared ? `/court/shared/${token}` : `/court/cases/${no}/owner`
  // ponytail: polls every 15 s; the API also pushes VotesUpdated on /hubs/live for when the page moves to SignalR.
  const q = useQuery({ queryKey: courtKey('owner', path), queryFn: () => api<OwnerView>(path), refetchInterval: 15_000 })

  if (q.error)
    return (
      <Wrap>
        <FormError message={q.error instanceof ApiError && q.error.status === 404
          ? shared ? 'This link no longer works. The case may have been removed, or sharing turned off.' : "We couldn't find this case. It may have been removed."
          : q.error.message} />
        <Link to={shared ? '/court' : '/arguments'} className="font-semibold text-brand">{shared ? 'Go to the public court' : 'Back to my arguments'}</Link>
      </Wrap>
    )
  if (!q.data) return <Wrap><p className="text-muted">Loading…</p></Wrap>
  const v = q.data
  const total = v.crowd.votesA + v.crowd.votesB
  const open = v.status === 'Open'

  return (
    <Wrap>
      <section className="flex flex-wrap items-end justify-between gap-8">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold tracking-[0.08em] text-white uppercase">
              {shared ? 'Shared case' : 'Your case'} · {caseLabel(v.caseNo)}
            </span>
            <span className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold ${open ? 'bg-[#C8FFE9] text-[#0E5E4F]' : 'bg-[#EEEAFB] text-ink'}`}>
              {open ? 'Live in the court' : v.status === 'Hidden' ? 'Hidden after reports, waiting for review' : 'Closed, the result is final'}
            </span>
          </div>
          <h1 className="m-0 font-display text-[clamp(52px,7.4vw,100px)] leading-[0.95] font-normal">{v.name}<span className="text-pink">.</span></h1>
          <p className="m-0 max-w-150 text-lg leading-relaxed text-muted">
            {shared ? 'Your partner shared this private page with you. ' : 'Only you can see this page. '}
            Strangers see Partner A and Partner B, never your names: <b className="font-semibold text-ink">{v.partnerAName}</b> is Partner A
            and <b className="font-semibold text-ink">{v.partnerBName}</b> is Partner B.
          </p>
        </div>
        {!shared && <OwnerActions v={v} />}
      </section>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] border-y-2 border-dashed border-line">
        <Tile label="Votes" value={total.toLocaleString()} sub={`+${v.lastHour.toLocaleString()} in the last hour`} first />
        <Tile label="Crowd says" value={total ? `${v.crowd.aPct >= 50 ? 'A' : 'B'} ${Math.max(v.crowd.aPct, 100 - v.crowd.aPct)}%` : '–'} sub={total ? `${v.crowd.aPct >= 50 ? v.partnerAName : v.partnerBName}'s side` : 'no votes yet'} />
        <Tile label="AI said" value={v.ai.draw ? 'Draw' : `${v.ai.a >= v.ai.b ? 'A' : 'B'} ${Math.max(v.ai.a, v.ai.b)}%`}
          sub={v.agree === null ? 'nothing to compare yet' : v.agree ? 'crowd agrees' : 'crowd disagrees'} />
        <Tile label={open ? 'Closes in' : 'Closed'} value={open ? timeLeft(v.closesAt) : new Date(v.closesAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          sub={open ? 'then the result is final' : 'the result is public'} />
      </section>

      <section className="flex flex-col gap-4.5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="m-0 font-display text-[clamp(30px,3.6vw,42px)] font-normal">How the vote moved</h2>
          <span className="text-[15px] text-subtle">Share of votes for Partner A, {v.hoursPerPoint === 1 ? 'hour by hour' : `every ${v.hoursPerPoint} hours`} since posting</span>
        </div>
        <div className="card p-6"><Hourly v={v} /></div>
      </section>

      <section className="flex flex-wrap items-start gap-9">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
          <h2 className="m-0 font-display text-[clamp(30px,3.6vw,42px)] font-normal">Why people voted</h2>
          <div className="card p-6"><ReasonBars reasons={v.reasons} votes={total} /></div>
        </div>
        {!shared && <Settings v={v} />}
      </section>
    </Wrap>
  )
}

function Tile({ label, value, sub, first }: { label: string; value: string; sub: string; first?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 py-5.5 ${first ? 'pr-5.5' : 'border-dashed border-line px-5.5 sm:border-l-2'}`}>
      <Cap>{label}</Cap>
      <span className="font-display text-[clamp(36px,4.4vw,52px)] leading-none">{value}</span>
      <span className="text-sm text-subtle">{sub}</span>
    </div>
  )
}

/**
 * Partner A's share at the end of each step: one series, one color, a dashed line at 50%.
 * Each bar names its value on hover, and the same numbers are listed for screen readers.
 */
function Hourly({ v }: { v: OwnerView }) {
  const label = (i: number) => `${(i + 1) * v.hoursPerPoint}h`
  const every = Math.ceil(v.hourly.length / 12) // at most 12 axis labels
  const last = [...v.hourly].reverse().find((p) => p !== null)
  return (
    <figure className="m-0 flex flex-col gap-2.5">
      <div className="relative flex h-55 items-end gap-2" aria-hidden="true">
        <span className="absolute inset-x-0 bottom-1/2 border-t-2 border-dashed border-line" />
        {v.hourly.map((p, i) => (
          <span key={i} className="group relative z-1 flex h-full min-w-0 flex-1 items-end" title={p === null ? `${label(i)}: no votes yet` : `${label(i)}: Partner A ${p}%`}>
            <span className="w-full rounded-t-md bg-[#3346F0] group-hover:bg-brand" style={{ height: `${p ?? 0}%` }} />
          </span>
        ))}
      </div>
      <div className="flex gap-2 text-xs text-subtle" aria-hidden="true">
        {v.hourly.map((_, i) => <span key={i} className="min-w-0 flex-1 text-center">{i % every === 0 ? label(i) : ''}</span>)}
      </div>
      <ul className="sr-only">
        {v.hourly.map((p, i) => <li key={i}>{label(i)}: {p === null ? 'no votes yet' : `Partner A ${p}%`}</li>)}
      </ul>
      <figcaption className="text-[13px] text-subtle">
        Dashed line is 50%.{' '}
        {last == null ? 'No votes yet.' : last === 50 ? "It's level right now." : `Partner ${last > 50 ? 'A' : 'B'} leads right now.`}
      </figcaption>
    </figure>
  )
}

function OwnerActions({ v }: { v: OwnerView }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const remove = useMutation({
    mutationFn: () => api(`/court/cases/${v.caseNo}/owner`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries()
      navigate('/arguments', { replace: true })
    },
  })
  const copy = async () => {
    await navigator.clipboard.writeText(`${location.origin}/court/shared/${v.shareToken}`)
    setCopied(true)
  }
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="btn btn-ghost" disabled={!v.shareToken} title={v.shareToken ? undefined : 'Turn on sharing below first'} onClick={copy}>
          {copied ? 'Link copied' : 'Copy link'}
        </button>
        {confirm ? (
          <button type="button" className="btn btn-ghost border-rose text-rose" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {remove.isPending ? 'Removing…' : 'Yes, remove it'}
          </button>
        ) : (
          <button type="button" className="btn btn-ghost border-rose text-rose" onClick={() => setConfirm(true)}>Remove from court</button>
        )}
      </div>
      {confirm && <span className="text-sm text-subtle">The case and its votes go for good. Your argument stays.</span>}
      <FormError message={remove.error?.message} />
    </div>
  )
}

function Settings({ v }: { v: OwnerView }) {
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: (body: { dailySummary?: boolean; sharing?: boolean }) => api<OwnerView>(`/court/cases/${v.caseNo}/owner`, { method: 'PATCH', json: body }),
    onSuccess: (next) => qc.setQueryData(courtKey('owner', `/court/cases/${v.caseNo}/owner`), next),
  })
  const opts = [
    { on: v.dailySummary, title: 'Email me a daily summary', sub: 'New votes and how the split moved, on days with votes.', flip: () => save.mutate({ dailySummary: !v.dailySummary }) },
    { on: !!v.shareToken, title: `Share this page with ${v.partnerBName}`, sub: 'They get the same private view through a link. Turning it off breaks the old link.', flip: () => save.mutate({ sharing: !v.shareToken }) },
  ]
  return (
    <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
      <h2 className="m-0 font-display text-[clamp(30px,3.6vw,42px)] font-normal">Settings</h2>
      <div className="flex flex-col border-t-2 border-dashed border-line">
        {opts.map((o) => (
          <button key={o.title} type="button" role="switch" aria-checked={o.on} disabled={save.isPending} onClick={o.flip}
            className="flex cursor-pointer items-center gap-4 border-b-2 border-dashed border-line px-1 py-4 text-left">
            <span className="flex flex-1 flex-col gap-0.75">
              <span className="font-semibold">{o.title}</span>
              <span className="text-[13px] text-subtle">{o.sub}</span>
            </span>
            <span aria-hidden="true" className={`relative h-7 w-12 flex-none rounded-full ${o.on ? 'bg-brand' : 'bg-line'}`}>
              <i className={`absolute top-0.75 left-0.75 size-5.5 rounded-full bg-white transition-transform ${o.on ? 'translate-x-5' : ''}`} />
            </span>
          </button>
        ))}
      </div>
      <FormError message={save.error?.message} />
    </div>
  )
}

function Wrap({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-300 flex-col gap-13 px-4 pt-11 pb-28 sm:px-6">{children}</main>
}
