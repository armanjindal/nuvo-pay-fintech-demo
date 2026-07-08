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

export async function refundTransaction(id: string): Promise<Transaction> {
  const res = await fetch(`/transactions/${id}/refund`, { method: 'POST' })
  if (!res.ok) {
    let detail = `refund failed: ${res.status}`
    try {
      const body = await res.json()
      if (body?.detail) detail = body.detail
    } catch {
      // non-JSON error body — fall back to the status message above
    }
    throw new Error(detail)
  }
  return res.json()
}
