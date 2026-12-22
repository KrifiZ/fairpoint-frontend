import { useQuery } from '@tanstack/react-query'
import { api, ApiError } from '../../shared/utils/api/client'
import type { ArgumentDetails, ArgumentStatus } from '../../shared/types/api'

export const FINAL: ArgumentStatus[] = ['Done', 'Failed', 'Flagged']
export const argumentKey = (id: string) => ['argument', id]

/** One argument. While it is still being processed it asks again every 2 seconds. */
export function useArgument(id: string, enabled = true) {
  return useQuery({
    queryKey: argumentKey(id),
    queryFn: () => api<ArgumentDetails>(`/arguments/${id}`),
    enabled,
    // ponytail: polling every 2 s, also for the recording tape; the API pushes the same events on /hubs/progress
    // (StepChanged, ChunkProcessed) for a SignalR client if 2 s ever feels slow.
    refetchInterval: (q) => (q.state.error || (q.state.data && FINAL.includes(q.state.data.status)) ? false : 2000),
  })
}

export const LANGUAGE_NAMES: Record<string, string> = { auto: 'Auto-detected', en: 'English', pl: 'Polski', de: 'Deutsch', es: 'Español' }

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** What to show when loading an argument fails. Someone else's argument is a 404 too. */
export const loadError = (e: Error) =>
  e instanceof ApiError && e.status === 404 ? "We couldn't find this argument. It may have been deleted." : e.message
