// Thin fetch client for the NuvoPay API. All calls go through the Vite proxy to :8000.

export type Transaction = {
  id: string
  customer_id: string
  merchant: string
  amount_cents: number
  currency: string
  card_brand: string
  card_last4: string
  status: 'succeeded' | 'refunded'
  fraud_flagged: number // 0 or 1 from SQLite
  created_at: string
}

export type Metrics = {
  total: number
  gross_volume_cents: number
  succeeded: number
  refunded: number
  flagged: number
  duplicates: number
}

export type Customer = {
  customer_id: string
  txn_count: number
  total_cents: number
}

export type Filters = {
  status: string // '' = all
  search: string
  card_brand: string // '' = all
  flagged: boolean
}

export const EMPTY_FILTERS: Filters = { status: '', search: '', card_brand: '', flagged: false }

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`)
  return res.json()
}

export function fetchTransactions(filters: Filters): Promise<Transaction[]> {
  const p = new URLSearchParams({ limit: '100' })
  if (filters.status) p.set('status', filters.status)
  if (filters.search) p.set('search', filters.search)
  if (filters.card_brand) p.set('card_brand', filters.card_brand)
  if (filters.flagged) p.set('flagged', 'true')
  return get<Transaction[]>(`/transactions?${p}`)
}

export const fetchMetrics = () => get<Metrics>('/metrics')
export const fetchCustomers = () => get<Customer[]>('/customers')

// Refund moves money, so it's a POST. The API returns the updated transaction; on failure
// (e.g. 409 when the charge is already refunded) we surface the server's `detail` message.
export async function refundTransaction(id: string): Promise<Transaction> {
  const res = await fetch(`/transactions/${id}/refund`, { method: 'POST' })
  if (!res.ok) {
    const detail = await res.json().then((b) => b?.detail).catch(() => null)
    throw new Error(detail || `Refund failed: ${res.status}`)
  }
  return res.json()
}
