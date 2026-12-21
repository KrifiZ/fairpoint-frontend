import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../shared/utils/api/client'
import type { ArgumentListItem, ArgumentStatus, Usage } from '../shared/types/api'
import { FINAL, formatDate } from '../features/arguments/useArgument'
import { FormError } from '../features/auth/components'

const SOURCE = { Text: 'chat', Record: 'recording', Upload: 'upload' }

const BADGE: Record<'done' | 'flagged' | 'failed' | 'working', { label: string; className: string }> = {
  done: { label: 'Verdict ready', className: 'bg-brand text-white' },
  flagged: { label: 'No score', className: 'bg-ink text-white' },
  failed: { label: 'Failed', className: 'border-[1.5px] border-rose text-rose' },
  working: { label: 'Working on it', className: 'border-[1.5px] border-dashed border-rose bg-[#FFE0EF] text-rose' },
}
const badge = (s: ArgumentStatus) => (s === 'Done' ? 'done' : s === 'Flagged' ? 'flagged' : s === 'Failed' ? 'failed' : 'working')

export default function ArgumentsPage() {
  const list = useQuery({
    queryKey: ['arguments'],
    queryFn: () => api<ArgumentListItem[]>('/arguments'),
    // Keeps "Working on it" rows current without a reload.
    refetchInterval: (q) => (q.state.data?.some((a) => !FINAL.includes(a.status)) ? 3000 : false),
  })
  const usage = useQuery({ queryKey: ['usage'], queryFn: () => api<Usage>('/me/usage') }).data

  return (
    <main className="mx-auto flex max-w-300 flex-col gap-8 px-4 pt-9 pb-24 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="m-0 font-logo text-[clamp(40px,6vw,80px)] leading-[1.05] tracking-[-0.02em]">
            My <span className="text-brand">arguments</span>
          </h1>
          {usage?.limit != null && (
            <p className="m-0 text-muted">
              {Math.max(usage.limit - usage.used, 0)} of {usage.limit} free arguments left this month.
            </p>
          )}
        </div>
        <Link to="/new" className="btn btn-go">Start an argument</Link>
      </div>

      {list.error ? (
        <FormError message={list.error.message} />
      ) : !list.data ? (
        <p className="text-muted">Loading…</p>
      ) : list.data.length === 0 ? (
        <div className="card flex flex-col items-start gap-4 p-10">
          <h2 className="m-0 font-display text-3xl font-normal">No arguments yet</h2>
          <p className="m-0 max-w-130 text-lg leading-relaxed text-muted">
            Paste a chat you had, and we'll write it up as a script and tell you who argued fairer.
          </p>
          <Link to="/new" className="btn btn-go">Start your first argument</Link>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {list.data.map((a) => {
            const b = BADGE[badge(a.status)]
            const people = a.speakerAName && a.speakerBName ? `${a.speakerAName} vs ${a.speakerBName}` : null
            return (
              <li key={a.id}>
                <Link
                  to={`/arguments/${a.id}`}
                  className="card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-5 transition-transform hover:-translate-y-0.5"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate font-display text-2xl">{a.title ?? people ?? 'Untitled argument'}</span>
                    <span className="text-sm font-semibold text-subtle">
                      {[a.title && people, formatDate(a.createdAt), SOURCE[a.source]].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-semibold tracking-[0.06em] uppercase ${b.className}`}>{b.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
