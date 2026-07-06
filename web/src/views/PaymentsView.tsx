import { useEffect, useMemo, useState } from 'react'
import {
  EMPTY_FILTERS,
  fetchMetrics,
  fetchTransactions,
  PAGE_SIZE,
  type Filters,
  type Metrics,
  type Transaction,
} from '../api'
import StatCards from '../components/StatCards'
import FiltersBar from '../components/Filters'
import TransactionsTable from '../components/TransactionsTable'
import TransactionDrawer from '../components/TransactionDrawer'
import Pagination from '../components/Pagination'

const dupKey = (t: Transaction) => `${t.customer_id}|${t.merchant}|${t.amount_cents}|${t.card_last4}`

export default function PaymentsView() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [offset, setOffset] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [total, setTotal] = useState(0)
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [selected, setSelected] = useState<Transaction | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Changing filters starts the result set over from the first page.
  const changeFilters = (f: Filters) => {
    setFilters(f)
    setOffset(0)
  }

  // Refetch when filters or page change, then poll every 3s so the table feels live.
  useEffect(() => {
    let active = true
    const load = () =>
      Promise.all([fetchTransactions(filters, offset), fetchMetrics()])
        .then(([page, m]) => {
          if (!active) return
          setTransactions(page.items)
          setTotal(page.total)
          setMetrics(m)
          setError(null)
        })
        .catch((e) => active && setError(String(e)))
    load()
    const id = setInterval(load, 3000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [filters, offset])

  // A confirmed refund flips the row (and the open drawer) to `refunded` immediately,
  // without waiting for the next poll or a page reload.
  const handleRefunded = (updated: Transaction) => {
    setTransactions((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    setSelected((cur) => (cur && cur.id === updated.id ? updated : cur))
  }

  // A duplicate charge = same customer + merchant + amount + card seen more than once.
  const isDuplicate = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of transactions) counts.set(dupKey(t), (counts.get(dupKey(t)) ?? 0) + 1)
    return (t: Transaction) => (counts.get(dupKey(t)) ?? 0) > 1
  }, [transactions])

  return (
    <>
      <header className="view-header">
        <h1>Payments</h1>
        <p className="view-sub">Every charge processed through NovaPay</p>
      </header>

      {metrics && <StatCards metrics={metrics} />}
      <FiltersBar filters={filters} onChange={changeFilters} />

      {error ? (
        <p className="error">Can’t reach the API — is it running on :8000? ({error})</p>
      ) : null}

      <TransactionsTable transactions={transactions} isDuplicate={isDuplicate} onSelect={setSelected} />
      <Pagination offset={offset} pageSize={PAGE_SIZE} total={total} onChange={setOffset} />

      {selected && (
        <TransactionDrawer
          transaction={selected}
          onClose={() => setSelected(null)}
          onRefunded={handleRefunded}
        />
      )}
    </>
  )
}
