import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/utils/api/client'
import type { NotificationItem, NotificationPage, NotificationType } from '../../shared/types/api'
import { notificationsKey, useMarkAllRead, useOpenNotification, when } from './notifications'

// One letter in a colored square per kind, as in the design.
const ICON: Record<NotificationType, [string, string, string]> = {
  VerdictReady: ['V', '#3346F0', '#FFFFFF'],
  ProcessingFailed: ['!', '#B0145F', '#FFFFFF'],
  CourtVotes: ['C', '#1B1440', '#FFC6E8'],
  CaseClosed: ['C', '#1B1440', '#FFC6E8'],
  ProActive: ['P', '#FF6FB5', '#1B1440'],
  EmailVerified: ['E', '#C8FFE9', '#0E5E4F'],
  Quota: ['Q', '#FFF2B8', '#1B1440'],
}

export function NotificationRow({ n, onOpen, compact = false }: { n: NotificationItem; onOpen: (n: NotificationItem) => void; compact?: boolean }) {
  const [letter, bg, fg] = ICON[n.type] ?? ['•', '#EEEAFB', '#1B1440']
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className={`flex w-full cursor-pointer items-start gap-3.5 text-left hover:bg-[#F7F4FF] ${compact ? 'px-4 py-3' : 'px-5 py-4'} ${n.readAt ? '' : 'bg-[#FBFAFF]'}`}
      >
        <span aria-hidden="true" className="flex size-9.5 flex-none items-center justify-center rounded-[10px] font-display text-base" style={{ background: bg, color: fg }}>
          {letter}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={`leading-snug ${n.readAt ? 'font-medium' : 'font-semibold'}`}>{n.title}</span>
          {n.body && <span className="text-sm leading-snug text-muted">{n.body}</span>}
          <span className="text-xs text-subtle">{when(n.createdAt)}</span>
        </span>
        {!n.readAt && <span className="mt-2 size-2.5 flex-none rounded-full bg-pink" aria-label="Unread" />}
      </button>
    </li>
  )
}

/** The bell in the navbar: unread count, and the latest four in a dropdown. */
export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const openOne = useOpenNotification()
  const markAll = useMarkAllRead()
  // ponytail: polls every 30 s; the API also pushes NotificationCreated on /hubs/live for a SignalR client later.
  const q = useQuery({ queryKey: notificationsKey('latest'), queryFn: () => api<NotificationPage>('/notifications'), refetchInterval: 30_000 })
  const unread = q.data?.unread ?? 0

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative flex size-10.5 cursor-pointer items-center justify-center rounded-full bg-[#EEEAFB]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1B1440" strokeWidth="2" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {unread > 0 && (
          <b className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full border-2 border-white bg-pink px-1 text-[11px] text-ink">
            {unread > 9 ? '9+' : unread}
          </b>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-[18px] border-[1.5px] border-ink/14 bg-white shadow-[10px_10px_0_var(--color-haze)]">
          <div className="flex items-center justify-between border-b-[1.5px] border-dashed border-dash px-4 py-3">
            <b className="font-display text-lg font-normal">Notifications</b>
            {unread > 0 && (
              <button type="button" className="cursor-pointer text-sm font-semibold text-brand" onClick={() => markAll.mutate()}>Mark all read</button>
            )}
          </div>
          {q.data?.items.length ? (
            <ul className="m-0 list-none divide-y divide-dashed divide-dash p-0">
              {q.data.items.slice(0, 4).map((n) => (
                <NotificationRow key={n.id} n={n} compact onOpen={(x) => { setOpen(false); openOne(x) }} />
              ))}
            </ul>
          ) : (
            <p className="m-0 px-4 py-6 text-muted">Nothing new yet.</p>
          )}
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t-[1.5px] border-dashed border-dash px-4 py-3 text-center font-semibold text-brand">
            See all notifications
          </Link>
        </div>
      )}
    </div>
  )
}
