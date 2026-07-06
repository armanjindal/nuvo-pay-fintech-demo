// Thin fetch client for the NovaPay API. All calls go through the Vite proxy to :8000.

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

export const PAGE_SIZE = 100

export type Page<T> = { items: T[]; total: number }

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`)
  return res.json()
}

export async function fetchTransactions(
  filters: Filters,
  offset = 0,
): Promise<Page<Transaction>> {
  const p = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) })
  if (filters.status) p.set('status', filters.status)
  if (filters.search) p.set('search', filters.search)
  if (filters.card_brand) p.set('card_brand', filters.card_brand)
  if (filters.flagged) p.set('flagged', 'true')

  const res = await fetch(`/transactions?${p}`)
  if (!res.ok) throw new Error(`GET /transactions failed: ${res.status}`)
  const items: Transaction[] = await res.json()
  // The API reports the unpaged total via a header so we can render "X of N".
  const total = Number(res.headers.get('X-Total-Count') ?? items.length)
  return { items, total }
}

export const fetchMetrics = () => get<Metrics>('/metrics')
export const fetchCustomers = () => get<Customer[]>('/customers')

// Refund a completed charge. On failure, surface the server's `detail` (e.g. the
// 409 "cannot refund a refunded transaction") so the UI can show a clear message.
export async function refundTransaction(id: string): Promise<Transaction> {
  const res = await fetch(`/transactions/${id}/refund`, { method: 'POST' })
  if (!res.ok) {
    const detail = await res
      .json()
      .then((b) => b?.detail)
      .catch(() => null)
    throw new Error(detail || `Refund failed (${res.status})`)
  }
  return res.json()
}
