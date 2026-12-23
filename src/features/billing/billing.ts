import { useMutation } from '@tanstack/react-query'
import { api } from '../../shared/utils/api/client'

export const PRO_PRICE = '€10'
export const PRO_ARGUMENTS = 100
export const FREE_ARGUMENTS = 3

export const FREE_FEATURES = [`${FREE_ARGUMENTS} arguments a month`, 'Record, upload or paste a chat', 'Full script and verdict', 'Two cases in the public court at once']
export const PRO_FEATURES = [`${PRO_ARGUMENTS} arguments a month`, 'Download scripts as text or PDF', 'As many court cases as you like', 'Cancel any time; Pro lasts to the end of the month paid']

/** Off to Stripe: Checkout to pay, or the customer portal to cancel, change the card or see invoices. */
export function useStripeRedirect(path: '/billing/checkout' | '/billing/portal') {
  return useMutation({
    mutationFn: () => api<{ url: string }>(path, { method: 'POST' }),
    onSuccess: ({ url }) => window.location.assign(url),
  })
}
