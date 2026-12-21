import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/utils/api/client'
import type { CourtSort, DocketRow, VoterStats } from '../../shared/types/api'

export const TOPICS = ['Food', 'Chores', 'Money', 'Family', 'Plans', 'Home', 'Other'] as const
export const DAYS = [3, 7, 14] as const

export const SORTS: { id: CourtSort; label: string }[] = [
  { id: 'trending', label: 'Trending' },
  { id: 'newest', label: 'Newest' },
  { id: 'close', label: 'Close calls' },
  { id: 'unvoted', label: 'Not voted yet' },
]

/** The four criteria, as the API names them. */
export const REASONS: Record<string, string> = {
  onTopic: 'On topic',
  listening: 'Listening',
  consistency: 'Consistency',
  respect: 'Respect',
}

export const REPORT_REASONS: Record<string, string> = {
  identifies: 'It could identify someone',
  harasses: 'It harasses someone',
  mocks: 'It mocks someone',
  other: 'Something else',
}

export const caseLabel = (no: number) => `#${String(no).padStart(4, '0')}`

export function sourceLabel(c: Pick<DocketRow, 'source' | 'messageCount' | 'durationMin'>) {
  if (c.source === 'Text') return `Chat · ${c.messageCount ?? 0} messages`
  return `Recording · ${c.durationMin ?? 1} min`
}

export function ago(iso: string) {
  const h = (Date.now() - Date.parse(iso)) / 3_600_000
  if (h < 1) return 'just now'
  if (h < 24) return `${Math.floor(h)} h ago`
  const d = Math.floor(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

export function timeLeft(iso: string) {
  const h = (Date.parse(iso) - Date.now()) / 3_600_000
  if (h <= 0) return 'closed'
  if (h < 24) return `${Math.ceil(h)} h`
  const d = Math.round(h / 24)
  return `${d} day${d === 1 ? '' : 's'}`
}

export const courtKey = (...parts: unknown[]) => ['court', ...parts]

/** The voter's record. Logged-out visitors have none, so the query only runs with a session. */
export function useVoterStats(enabled: boolean) {
  return useQuery({ queryKey: courtKey('stats'), queryFn: () => api<VoterStats>('/court/me/stats'), enabled })
}
