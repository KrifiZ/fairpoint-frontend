import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/utils/api/client'
import type { NotificationItem } from '../../shared/types/api'

export const notificationsKey = (...parts: unknown[]) => ['notifications', ...parts]

export function when(iso: string) {
  const min = (Date.now() - Date.parse(iso)) / 60_000
  if (min < 1) return 'just now'
  if (min < 60) return `${Math.floor(min)} min ago`
  if (min < 24 * 60) return `${Math.floor(min / 60)} h ago`
  if (min < 48 * 60) return 'yesterday'
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/** Marks one read and opens its link. Shared by the dropdown and the page. */
export function useOpenNotification() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const read = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: 'POST' }),
    onSettled: () => qc.invalidateQueries({ queryKey: notificationsKey() }),
  })
  return (n: NotificationItem) => {
    if (!n.readAt) read.mutate(n.id)
    if (n.link) navigate(n.link)
  }
}

export function useMarkAllRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationsKey() }),
  })
}

