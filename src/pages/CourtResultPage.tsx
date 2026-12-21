import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api, ApiError } from '../shared/utils/api/client'
import type { CourtResult, Side } from '../shared/types/api'
import { FormError } from '../features/auth/components'
import { SplitBar } from '../shared/components/ui/SplitBar'
import { Cap, ReasonBars } from '../features/court/components'
import { caseLabel, courtKey } from '../features/court/court'
import { tagLabel } from '../features/arguments/tags'

const side = (a: number, b: number): Side | null => (a === b ? null : a > b ? 'A' : 'B')

export default function CourtResultPage() {
  const no = Number(useParams().no)
  const r = useQuery({ queryKey: courtKey('result', no), queryFn: () => api<CourtResult>(`/court/cases/${no}/result`), retry: false })

  if (r.error) {
    const locked = r.error instanceof ApiError && r.error.status === 403
    return (
      <Wrap>
        <FormError message={locked ? 'Vote first: the result unlocks after you vote.' : r.error.message} />
        <Link to={locked ? `/court/${no}` : '/court'} className="font-semibold text-brand">{locked ? 'Read the case and vote' : 'Back to the docket'}</Link>
      </Wrap>
    )
  }
  if (!r.data) return <Wrap><p className="text-muted">Loading…</p></Wrap>
  const x = r.data
  const total = x.crowd.votesA + x.crowd.votesB
  const crowd = side(x.crowd.votesA, x.crowd.votesB)
  const ai = x.ai.draw ? null : side(x.ai.a, x.ai.b)
  const withCrowd = !!x.yourVote && x.yourVote === crowd
  const withAi = !!x.yourVote && x.yourVote === ai
  const moment = x.keyMoment

  return (
    <Wrap>
      <Link to="/court" className="self-start text-[15px] font-semibold text-brand">← Back to the docket</Link>

      <section className="flex flex-col gap-6.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-lg bg-ink px-3 py-1.5 text-[13px] font-semibold tracking-[0.08em] text-white uppercase">
            Case {caseLabel(x.caseNo)} · {x.topic}
          </span>
          <span className="text-sm font-semibold text-subtle">
            {x.name} · {total.toLocaleString()} votes{x.status === 'Closed' && ' · closed'}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-8">
          <h1 className="m-0 flex-[1_1_520px] font-display text-[clamp(52px,7.6vw,104px)] leading-[0.95] font-normal">
            {!x.yourVote ? (
              <>The crowd has <span className="hl">spoken</span></>
            ) : withCrowd && withAi ? (
              <>You sided with<br />the <span className="hl">crowd</span> and the AI</>
            ) : withCrowd ? (
              <>You sided with<br />the <span className="hl">crowd</span></>
            ) : withAi ? (
              <>You sided with<br />the <span className="hl">AI</span></>
            ) : (
              <>You went your<br /><span className="hl">own way</span></>
            )}
            <span className="text-pink">.</span>
          </h1>
          {x.yourVote && (
            <div aria-hidden="true" className="relative size-42.5 flex-none rotate-10 motion-safe:animate-wobble">
              <svg width="170" height="170" viewBox="-2 -2 104 104" className="absolute inset-0">
                <polygon points="50.0,0.0 58.7,12.0 71.7,5.0 74.3,19.5 89.1,18.8 85.1,33.1 98.7,38.9 89.0,50.0 98.7,61.1 85.1,66.9 89.1,81.2 74.3,80.5 71.7,95.0 58.7,88.0 50.0,100.0 41.3,88.0 28.3,95.0 25.7,80.5 10.9,81.2 14.9,66.9 1.3,61.1 11.0,50.0 1.3,38.9 14.9,33.1 10.9,18.8 25.7,19.5 28.3,5.0 41.3,12.0" fill="#FFF2B8" stroke="#1B1440" strokeWidth="2" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <span className="text-[10px] font-semibold tracking-[0.08em]">YOUR VOTE</span>
                <span className="font-display text-[28px] leading-none">{x.yourVote}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-4.5">
        <div className="flex flex-col gap-2.5">
          <Cap>The crowd</Cap>
          <SplitBar a={x.crowd.aPct} b={100 - x.crowd.aPct} nameA="Partner A" nameB="B" />
        </div>
        <div className="flex flex-col gap-2.5">
          <Cap>The AI judge</Cap>
          <SplitBar a={x.ai.a} b={x.ai.b} nameA="Partner A" nameB="B" />
        </div>
        <p className="m-0 max-w-180 text-[17px] leading-relaxed text-muted">
          {x.agree === null ? 'Not enough votes yet to compare the crowd with the AI.'
            : x.agree ? 'The crowd and the AI agree on this one.' : 'The crowd and the AI see this one differently.'}
          {x.ai.draw && ' The AI called it too close to name a winner.'}
        </p>
      </section>

      <section className="flex flex-wrap items-start gap-9">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-4.5">
          <h2 className="m-0 font-display text-[clamp(30px,3.6vw,42px)] font-normal">What decided it</h2>
          <span className="text-[15px] text-subtle">Reasons voters picked. They could choose more than one.</span>
          <div className="card p-6"><ReasonBars reasons={x.reasons} votes={total} /></div>
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-4.5">
          <h2 className="m-0 font-display text-[clamp(30px,3.6vw,42px)] font-normal">The AI's key moment</h2>
          {moment ? (
            <div className="card flex flex-col gap-2.5 p-5.5">
              <span className="text-[11px] font-semibold tracking-[0.08em]" style={{ color: moment.speaker === 'A' ? '#3346F0' : '#B0145F' }}>
                PARTNER {moment.speaker}{moment.at && ` · ${moment.at}`}
              </span>
              <p className={`m-0 px-3.5 py-2.5 text-base ${moment.speaker === 'A' ? 'rounded-[4px_14px_14px_14px] bg-[#DCE1FF]' : 'rounded-[14px_4px_14px_14px] bg-[#FFE0EF]'}`}>
                {moment.quote}
              </p>
              <span className="text-sm leading-normal text-muted">{moment.reason}</span>
              <span className="self-end text-[11px] font-semibold tracking-[0.08em] uppercase">
                {tagLabel(moment.tag)}
              </span>
            </div>
          ) : (
            <p className="m-0 text-muted">The AI didn't single out one moment.</p>
          )}
          <dl className="m-0 flex flex-col border-t-2 border-dashed border-line">
            <Record label="You agree with the crowd" value={`${x.record.agreedWithCrowd} of ${x.record.votes}`} />
            <Record label="You agree with the AI" value={`${x.record.agreedWithAi} of ${x.record.votes}`} />
          </dl>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3.5">
        <span className="font-display text-[26px]">{x.next ? `Next up: ${x.next.name}` : "You've judged every open case."}</span>
        <div className="flex flex-wrap gap-3">
          <Link to="/court" className="btn btn-ghost">Back to the docket</Link>
          {x.next && <Link to={`/court/${x.next.caseNo}`} className="btn btn-go">Judge the next case</Link>}
        </div>
      </section>
    </Wrap>
  )
}

function Record({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b-2 border-dashed border-line px-1 py-3.5">
      <dt className="font-semibold">{label}</dt>
      <dd className="m-0 font-display text-xl">{value}</dd>
    </div>
  )
}

function Wrap({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex max-w-300 flex-col gap-14 px-4 pt-11 pb-28 sm:px-6">{children}</main>
}
