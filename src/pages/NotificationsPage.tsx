import { useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { NotificationFilter, NotificationPage, NotificationSettings } from '../shared/types/api'
import { FormError } from '../features/auth/components'
import { Chip } from '../features/court/components'
import { notificationsKey, useMarkAllRead, useOpenNotification } from '../features/notifications/notifications'
import { NotificationRow } from '../features/notifications/components'

const FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'verdicts', label: 'Verdicts' },
  { id: 'court', label: 'Court' },
  { id: 'account', label: 'Account' },
]

const SWITCHES: { key: keyof NotificationSettings; title: string; sub: string }[] = [
  { key: 'verdictReady', title: 'Verdict is ready', sub: "When one finishes or can't be finished, for arguments where you ticked “Email me”." },
  { key: 'courtVotes', title: 'Votes on my court cases', sub: 'When a case passes 100, 500 and 1,000 votes.' },
  { key: 'dailySummary', title: 'Daily court summary', sub: 'One email a day, max, and only on days with new votes.' },
  { key: 'productNews', title: 'Product news', sub: 'A few times a year.' },
]

export default function NotificationsPage() {
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const openOne = useOpenNotification()
  const markAll = useMarkAllRead()
  const list = useInfiniteQuery({
    queryKey: notificationsKey('page', filter),
    queryFn: ({ pageParam }) =>
      api<NotificationPage>(`/notifications?filter=${filter}${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ''}`),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  })
  const items = list.data?.pages.flatMap((p) => p.items) ?? []
  const unread = list.data?.pages[0].unread ?? 0
  const startOfToday = new Date().setHours(0, 0, 0, 0)
  const groups = [
    ['Today', items.filter((n) => Date.parse(n.createdAt) >= startOfToday)],
    ['Earlier', items.filter((n) => Date.parse(n.createdAt) < startOfToday)],
  ] as const

  return (
    <main className="mx-auto flex max-w-300 flex-wrap items-start gap-10 px-4 pt-11 pb-28 sm:px-6">
      <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="m-0 font-display text-[clamp(44px,6vw,72px)] leading-none font-normal">Notifications</h1>
          {unread > 0 && (
            <button type="button" className="cursor-pointer font-semibold text-brand" onClick={() => markAll.mutate()}>Mark all read</button>
          )}
        </div>
        <div role="tablist" aria-label="Filter" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Chip key={f.id} role="tab" aria-selected={filter === f.id} on={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</Chip>
          ))}
        </div>
        {list.isPending ? (
          <p className="text-muted">Loading…</p>
        ) : list.error ? (
          <FormError message={list.error.message} />
        ) : items.length === 0 ? (
          <div className="card px-6 py-10 text-center text-muted">{filter === 'unread' ? "You're all caught up." : 'Nothing here yet.'}</div>
        ) : (
          groups.filter(([, g]) => g.length).map(([label, g]) => (
            <section key={label} className="flex flex-col gap-2.5">
              <h2 className="m-0 text-xs font-semibold tracking-[0.08em] text-subtle uppercase">{label}</h2>
              <ul className="card m-0 list-none divide-y divide-dashed divide-dash overflow-hidden p-0">
                {g.map((n) => <NotificationRow key={n.id} n={n} onOpen={openOne} />)}
              </ul>
            </section>
          ))
        )}
        {list.hasNextPage && (
          <button type="button" className="btn btn-ghost self-center" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
            {list.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </button>
        )}
      </section>
      <EmailSwitches />
    </main>
  )
}

/** Also linked from every switchable email as /settings/notifications. */
function EmailSwitches() {
  const qc = useQueryClient()
  const key = notificationsKey('settings')
  const settings = useQuery({ queryKey: key, queryFn: () => api<NotificationSettings>('/me/notification-settings') })
  const save = useMutation({
    mutationFn: (next: NotificationSettings) => api<NotificationSettings>('/me/notification-settings', { method: 'PUT', json: next }),
    onMutate: (next) => qc.setQueryData(key, next),
    onSuccess: (saved) => qc.setQueryData(key, saved),
    onError: () => qc.invalidateQueries({ queryKey: key }),
  })
  const s = settings.data
  return (
    <aside id="email" className="flex min-w-0 flex-[1_1_320px] scroll-mt-6 flex-col gap-4">
      <h2 className="m-0 font-display text-[28px] font-normal">Email me about</h2>
      <div className="flex flex-col border-t-2 border-dashed border-line">
        {SWITCHES.map((o) => (
          <button key={o.key} type="button" role="switch" aria-checked={!!s?.[o.key]} disabled={!s}
            onClick={() => s && save.mutate({ ...s, [o.key]: !s[o.key] })}
            className="flex cursor-pointer items-center gap-4 border-b-2 border-dashed border-line px-1 py-4 text-left">
            <span className="flex flex-1 flex-col gap-0.75">
              <span className="font-semibold">{o.title}</span>
              <span className="text-[13px] text-subtle">{o.sub}</span>
            </span>
            <span aria-hidden="true" className={`relative h-7 w-12 flex-none rounded-full ${s?.[o.key] ? 'bg-brand' : 'bg-line'}`}>
              <i className={`absolute top-0.75 left-0.75 size-5.5 rounded-full bg-white transition-transform ${s?.[o.key] ? 'translate-x-5' : ''}`} />
            </span>
          </button>
        ))}
      </div>
      <FormError message={save.error?.message} />
      <p className="m-0 text-sm text-subtle">Account and payment emails are always sent.</p>
    </aside>
  )
}
