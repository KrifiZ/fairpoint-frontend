import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../../shared/utils/api/client'
import type { Me } from '../../shared/types/api'

export const meKey = ['me']

/** The signed-in user, or null when logged out. */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: () =>
      api<Me>('/me').catch((e) => {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }),
    staleTime: 5 * 60_000,
  })
}

/**
 * After logging out or closing the account: nobody is logged in, and nothing of theirs stays cached.
 * The me query is set, not removed, so the navbar watching it updates; clear() would cut it off and leave it stale.
 */
export function forgetSession(qc: QueryClient) {
  qc.setQueryData(meKey, null)
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== meKey[0] })
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => forgetSession(qc),
  })
}
