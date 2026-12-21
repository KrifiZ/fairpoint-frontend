import { useState } from 'react'
import { Link } from 'react-router'
import { useInfiniteQuery } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { CourtSort, DocketPage } from '../shared/types/api'
import { useMe } from '../features/auth/useMe'
import { FormError } from '../features/auth/components'
import { Band, Cap, Chip, MiniSplit } from '../features/court/components'
import { SORTS, TOPICS, ago, caseLabel, courtKey, sourceLabel, useVoterStats } from '../features/court/court'

export default function CourtPage() {
  const me = useMe().data
  const stats = useVoterStats(!!me).data
  const [sort, setSort] = useState<CourtSort>('trending')
  const [topic, setTopic] = useState<string | null>(null)
  const docket = useInfiniteQuery({
    queryKey: courtKey('docket', sort, topic),
    queryFn: ({ pageParam }) =>
      api<DocketPage>(`/court/cases?sort=${sort}${topic ? `&topic=${topic}` : ''}${pageParam ? `&cursor=${pageParam}` : ''}`),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // "Not voted yet" needs an account; logged out, the tab shows a prompt instead.
    enabled: sort !== 'unvoted' || !!me,
  })
  const rows = docket.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <>
      <Band />
      <main className="mx-auto flex max-w-300 flex-col gap-12 px-4 pt-12 pb-28 sm:px-6">
        <section className="flex flex-wrap items-end justify-between gap-10">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-4">
            <Cap>The public court</Cap>
            <h1 className="m-0 font-display text-[clamp(56px,8vw,108px)] leading-[0.95] font-normal">
              Real arguments.<br /><span className="hl">You</span> judge.
            </h1>
            <p className="m-0 max-w-140 text-[19px] leading-relaxed text-muted">
              Couples who chose to go public. Read the script, vote on who argued fairer, then see what the crowd and the AI said.
            </p>
          </div>
          {stats && (
            <dl className="m-0 flex min-w-0 flex-[0_1_320px] flex-col border-t-2 border-dashed border-line">
              {[['Your votes', stats.votes], ['Agreed with the crowd', stats.agreedWithCrowd], ['Agreed with the AI', stats.agreedWithAi]].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b-2 border-dashed border-line px-1 py-3.5">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="m-0 font-display text-[22px]">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section className="flex flex-col gap-4.5">
          <div className="flex flex-wrap items-center justify-between gap-3.5">
            <div role="tablist" aria-label="Sort" className="flex flex-wrap gap-2">
              {SORTS.map((s) => (
                <Chip key={s.id} role="tab" aria-selected={sort === s.id} on={sort === s.id} onClick={() => setSort(s.id)}>
                  {s.label}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Topic">
              <Cap className="mr-1">Topic</Cap>
              {[null, ...TOPICS].map((t) => (
                <Chip key={t ?? 'all'} aria-pressed={topic === t} on={topic === t} onClick={() => setTopic(t)}>
                  {t ?? 'All'}
                </Chip>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[90px_minmax(0,1fr)_210px_150px] gap-5 bg-[#F7F4FF] px-5.5 py-3.5 md:grid">
              <Cap>Case</Cap><Cap>Argument</Cap><Cap>Crowd so far</Cap><span />
            </div>
            {sort === 'unvoted' && !me ? (
              <p className="m-0 border-t-[1.5px] border-dashed border-dash px-5.5 py-8 text-muted">
                <Link to="/login" state={{ from: { pathname: '/court' } }} className="font-semibold text-brand">Log in</Link> to see the cases you haven't voted on.
              </p>
            ) : docket.isPending ? (
              <p className="m-0 border-t-[1.5px] border-dashed border-dash px-5.5 py-8 text-muted">Loading cases…</p>
            ) : docket.error ? (
              <div className="px-5.5 py-6"><FormError message={docket.error.message} /></div>
            ) : rows.length === 0 ? (
              <p className="m-0 border-t-[1.5px] border-dashed border-dash px-5.5 py-8 text-muted">
                {sort === 'unvoted' ? "You've voted on every open case. Check back later." : 'No open cases here yet.'}
              </p>
            ) : (
              <ul className="m-0 list-none p-0">
                {rows.map((c) => (
                  <li key={c.caseNo} className="grid grid-cols-[70px_minmax(0,1fr)] items-center gap-x-5 gap-y-3 border-t-[1.5px] border-dashed border-dash px-5.5 py-4.5 md:grid-cols-[90px_minmax(0,1fr)_210px_150px]">
                    <span className="font-display text-lg text-subtle">{caseLabel(c.caseNo)}</span>
                    <span className="flex min-w-0 flex-col gap-1.5">
                      <span className="font-display text-[22px] leading-[1.15]">{c.name}</span>
                      <span className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-subtle">
                        <span className="rounded-md bg-[#EEEAFB] px-2 py-0.75 text-ink">{c.topic}</span>
                        <span>{sourceLabel(c)}</span>
                        <span>· {ago(c.openedAt)}</span>
                        {c.closeCall && <span className="text-rose">· close call</span>}
                      </span>
                    </span>
                    <span className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
                      <MiniSplit split={c.votes === 0 ? null : c.split} />
                      <span className="text-[13px] font-semibold text-subtle">
                        {c.votes === 0 ? 'No votes yet' : c.split ? `A ${c.split.aPct}% · B ${100 - c.split.aPct}%` : `Vote to see · ${c.votes.toLocaleString()} votes`}
                      </span>
                    </span>
                    <Link
                      to={c.isOwner ? `/court/${c.caseNo}/owner` : c.yourVote ? `/court/${c.caseNo}/result` : `/court/${c.caseNo}`}
                      className={`btn col-span-2 min-h-11.5 justify-center text-base md:col-span-1 ${c.isOwner || c.yourVote ? 'btn-ghost' : 'btn-go'}`}
                    >
                      {c.isOwner ? 'Your case' : c.yourVote ? 'See results' : 'Judge it'}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {docket.hasNextPage && (
            <div className="flex justify-center">
              <button type="button" className="btn btn-ghost" disabled={docket.isFetchingNextPage} onClick={() => docket.fetchNextPage()}>
                {docket.isFetchingNextPage ? 'Loading…' : 'Load more cases'}
              </button>
            </div>
          )}
        </section>

        <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] border-y-2 border-dashed border-line">
          {[
            ['Only couples who opted in', 'Both partners agreed before the case was posted. Names are swapped for Partner A and Partner B.'],
            ['One account, one vote', "You need to be logged in. Votes can't be changed, so take your time with the script."],
            ['Results after you vote', "The crowd split and the AI verdict stay hidden until you've voted, so nobody just follows the majority."],
          ].map(([title, text], i) => (
            <div key={title} className={`flex flex-col gap-2 py-6 ${i ? 'border-dashed border-line px-6 sm:border-l-2' : 'pr-6'}`}>
              <span className="font-display text-[26px]">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-[17px] font-semibold">{title}</span>
              <span className="text-[15px] leading-[1.55] text-muted">{text}</span>
            </div>
          ))}
        </section>
      </main>
    </>
  )
}
