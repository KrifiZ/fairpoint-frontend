import { useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../shared/utils/api/client'
import type { CourtCase, Side, Split } from '../shared/types/api'
import { useMe } from '../features/auth/useMe'
import { FormError, SocialButtons } from '../features/auth/components'
import { Band, Cap, Chip, MiniSplit, Script } from '../features/court/components'
import { REASONS, REPORT_REASONS, ago, caseLabel, courtKey, sourceLabel } from '../features/court/court'

export default function CourtCasePage() {
  const no = Number(useParams().no)
  const me = useMe().data
  const c = useQuery({ queryKey: courtKey('case', no), queryFn: () => api<CourtCase>(`/court/cases/${no}`) })

  if (c.error)
    return (
      <Wrap>
        <FormError message={c.error instanceof ApiError && c.error.status === 404 ? "This case isn't in the court. It may have been removed." : c.error.message} />
        <Link to="/court" className="font-semibold text-brand">Back to the docket</Link>
      </Wrap>
    )
  if (!c.data) return <Wrap><p className="text-muted">Loading…</p></Wrap>
  const k = c.data
  const words = k.name.replace(/[.!?]$/, '').split(' ')

  return (
    <>
      <Band />
      <Wrap>
        <Link to="/court" className="self-start text-[15px] font-semibold text-brand">← Back to the docket</Link>
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold tracking-[0.08em] text-white uppercase">
              Case {caseLabel(k.caseNo)} · {k.topic}
            </span>
            <span className="text-sm font-semibold text-subtle">
              Posted {ago(k.openedAt)} · {sourceLabel(k).toLowerCase()} · {k.votes.toLocaleString()} votes so far
            </span>
          </div>
          <h1 className="m-0 font-display text-[clamp(48px,7vw,92px)] leading-[0.98] font-normal">
            {words.slice(0, -1).join(' ')} <span className="hl">{words.at(-1)}</span>.
          </h1>
          <div className="flex max-w-160 flex-col gap-1 text-lg leading-relaxed text-muted">
            <p className="m-0"><b className="font-semibold text-[#3346F0]">Partner A</b>: {k.summary.positionA}</p>
            <p className="m-0"><b className="font-semibold text-rose">Partner B</b>: {k.summary.positionB}</p>
          </div>
        </header>

        <div className="flex flex-wrap items-start gap-9">
          <section className="card min-w-0 flex-[999_1_560px] overflow-hidden">
            <div className="flex items-center justify-between gap-3 bg-ink px-5 py-3.5 text-white">
              <h2 className="m-0 font-display text-[19px] font-normal">The script</h2>
              <span className="text-xs font-semibold tracking-[0.08em] text-[#CFCBF0]">RETOLD BY FAIRPOINT · NAMES HIDDEN</span>
            </div>
            <div className="flex flex-col p-5"><Script lines={k.script} /></div>
          </section>

          <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5 lg:sticky lg:top-5">
            {k.isOwner ? (
              <Panel>
                <Cap>This is your case</Cap>
                <p className="m-0 leading-relaxed text-muted">You can't vote on it, but you can watch the votes come in.</p>
                <Link to={`/court/${k.caseNo}/owner`} className="btn btn-go w-full justify-center">Open your case page</Link>
              </Panel>
            ) : k.yourVote && k.split ? (
              <Voted choice={k.yourVote} split={k.split} no={k.caseNo} />
            ) : k.status === 'Closed' ? (
              <Panel>
                <Cap>Voting has closed</Cap>
                <Link to={`/court/${k.caseNo}/result`} className="btn btn-go w-full justify-center">See the result</Link>
              </Panel>
            ) : (
              <VotePanel no={k.caseNo} loggedIn={!!me} verified={!!me?.emailVerifiedAt} />
            )}
            <div className="flex justify-between gap-3 p-1 text-sm font-semibold">
              <Link to="/court" className="text-brand">Skip this case</Link>
              {me && !k.isOwner && <Report no={k.caseNo} />}
            </div>
          </aside>
        </div>
      </Wrap>
    </>
  )
}

function VotePanel({ no, loggedIn, verified }: { no: number; loggedIn: boolean; verified: boolean }) {
  const qc = useQueryClient()
  const location = useLocation()
  const [picked, setPicked] = useState<string[]>([])
  const [asking, setAsking] = useState(false)
  const vote = useMutation({
    mutationFn: (choice: Side) => api<Split>(`/court/cases/${no}/vote`, { method: 'POST', json: { choice, reasons: picked } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: courtKey() }),
  })
  const cast = (s: Side) => (loggedIn && verified ? vote.mutate(s) : setAsking(true))

  return (
    <Panel>
      <h2 className="m-0 font-display text-[32px] leading-[1.05] font-normal">Who argued <span className="hl">fairer</span>?</h2>
      <div className="flex flex-col gap-3">
        {(['A', 'B'] as const).map((s) => (
          <button
            key={s}
            type="button"
            disabled={vote.isPending}
            onClick={() => cast(s)}
            className={`flex min-h-26 cursor-pointer flex-col items-start justify-center gap-1 rounded-2xl border-[1.5px] border-ink px-5.5 text-left disabled:cursor-wait ${
              s === 'A' ? 'bg-[#3346F0] text-white' : 'bg-[repeating-linear-gradient(-45deg,#FF6FB5_0_10px,#FF8CC6_10px_20px)] text-ink'
            }`}
          >
            <span className={`text-xs font-semibold tracking-[0.08em] uppercase ${s === 'A' ? 'text-haze' : ''}`}>Vote</span>
            <span className="font-display text-[30px]">Partner {s}</span>
          </button>
        ))}
      </div>
      {asking && (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-[#A99BFF] bg-[#F7F4FF] p-4" role="alert">
          {loggedIn ? (
            <>
              <b>Verify your email to vote</b>
              <span className="text-sm text-muted">Every vote is tied to a checked account, so nobody votes twice.</span>
              <Link to="/verify" className="btn btn-go justify-center">Verify my email</Link>
            </>
          ) : (
            <LinkLogin returnTo={location.pathname} />
          )}
        </div>
      )}
      <div className="flex flex-col gap-2.5 border-t-2 border-dashed border-dash pt-4">
        <span className="text-[15px] font-semibold">What decided it for you? <span className="font-medium text-subtle">Optional</span></span>
        <div className="flex flex-wrap gap-2">
          {Object.entries(REASONS).map(([id, label]) => {
            const on = picked.includes(id)
            return (
              <Chip key={id} aria-pressed={on} on={on} onClick={() => setPicked(on ? picked.filter((p) => p !== id) : [...picked, id])}>
                {label}
              </Chip>
            )
          })}
        </div>
      </div>
      <FormError message={vote.error?.message} />
      <span className="text-[13px] leading-normal text-subtle">
        One vote per account. It can't be changed later. The crowd split and the AI verdict appear after you vote.
      </span>
    </Panel>
  )
}

// "Log in to vote": a one-time link by email, which also makes the account for a new address.
function LinkLogin({ returnTo }: { returnTo: string }) {
  const location = useLocation()
  const [email, setEmail] = useState('')
  const send = useMutation({ mutationFn: () => api('/auth/login-link', { method: 'POST', json: { email: email.trim(), returnTo } }) })
  if (send.isSuccess)
    return (
      <>
        <b>Check your inbox</b>
        <span className="text-sm text-muted">If the address is right, a login link is on its way to <b className="text-ink">{email.trim()}</b>. It works once, for 15 minutes.</span>
        <button type="button" className="self-start text-sm font-semibold text-brand underline" onClick={() => send.reset()}>Use a different email</button>
      </>
    )
  return (
    <>
      <b>Log in to vote</b>
      <span className="text-sm text-muted">Every vote is tied to an account so nobody can vote twice. You can still read every case without one.</span>
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(e) => {
          e.preventDefault()
          send.mutate()
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base font-normal outline-none focus:border-brand focus:ring-3 focus:ring-haze" />
        </label>
        <button type="submit" className="btn btn-go justify-center" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Send me a login link'}</button>
      </form>
      <FormError message={send.error?.message} />
      <SocialButtons verb="Continue" />
      <span className="text-[13px] text-subtle">
        New here? The same link makes your account, and by asking for it you confirm you're 18 or older and agree to the{' '}
        <Link to="/terms" className="font-semibold text-brand">Terms</Link>. Voting is free and doesn't use your monthly arguments.{' '}
        <Link to="/login" state={{ from: location }} className="font-semibold text-brand">Log in with a password</Link>
      </span>
    </>
  )
}

function Voted({ choice, split, no }: { choice: Side; split: Split; no: number }) {
  return (
    <Panel>
      <Cap>You voted Partner {choice}</Cap>
      <MiniSplit split={split} />
      <span className="flex justify-between font-display text-lg">
        <span className="text-[#3346F0]">A {split.aPct}%</span>
        <span className="text-rose">B {100 - split.aPct}%</span>
      </span>
      <span className="text-sm font-semibold text-subtle">{(split.votesA + split.votesB).toLocaleString()} votes</span>
      <Link to={`/court/${no}/result`} className="btn btn-go w-full justify-center">See the full result</Link>
    </Panel>
  )
}

function Report({ no }: { no: number }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('identifies')
  const report = useMutation({ mutationFn: () => api(`/court/cases/${no}/report`, { method: 'POST', json: { reason } }) })
  if (report.isSuccess) return <span className="text-subtle">Thanks, we'll take a look.</span>
  if (!open) return <button type="button" className="cursor-pointer font-semibold text-rose" onClick={() => setOpen(true)}>Report</button>
  return (
    <form
      className="flex flex-col gap-2 text-left"
      onSubmit={(e) => {
        e.preventDefault()
        report.mutate()
      }}
    >
      {Object.entries(REPORT_REASONS).map(([id, label]) => (
        <label key={id} className="flex items-center gap-2 font-medium">
          <input type="radio" name="reason" checked={reason === id} onChange={() => setReason(id)} /> {label}
        </label>
      ))}
      <button type="submit" className="cursor-pointer self-start font-semibold text-rose" disabled={report.isPending}>Send report</button>
      <FormError message={report.error?.message} />
    </form>
  )
}

function Panel({ children }: { children: ReactNode }) {
  return <div className="card flex flex-col gap-4.5 p-6">{children}</div>
}

function Wrap({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-300 flex-col gap-11 px-4 pt-11 pb-28 sm:px-6">{children}</main>
}
