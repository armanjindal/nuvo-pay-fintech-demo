import { useEffect, useMemo, useState } from 'react'
import {
  EMPTY_FILTERS,
  fetchMetrics,
  fetchTransactions,
  refundTransaction,
  type Filters,
  type Metrics,
  type Transaction,
} from '../api'
import StatCards from '../components/StatCards'
import FiltersBar from '../components/Filters'
import TransactionsTable from '../components/TransactionsTable'
import TransactionDrawer from '../components/TransactionDrawer'

const dupKey = (t: Transaction) => `${t.customer_id}|${t.merchant}|${t.amount_cents}|${t.card_last4}`

export default function PaymentsView() {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [selected, setSelected] = useState<Transaction | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Refetch when filters change, then poll every 3s so the table feels live.
  useEffect(() => {
    let active = true
    const load = () =>
      Promise.all([fetchTransactions(filters), fetchMetrics()])
        .then(([txns, m]) => {
          if (!active) return
          setTransactions(txns)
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
  }, [filters])

  // Refund, then reflect it immediately (no reload): update the table row, the open drawer,
  // and the dashboard metrics. The 3s poll would eventually catch up, but this is instant.
  async function handleRefund(id: string) {
    const updated = await refundTransaction(id)
    setTransactions((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
    setSelected(updated)
    setMetrics(await fetchMetrics())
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
        <p className="view-sub">Every charge processed through NuvoPay</p>
      </header>

      {metrics && <StatCards metrics={metrics} />}
      <FiltersBar filters={filters} onChange={setFilters} />

      {error ? (
        <p className="error">Can’t reach the API — is it running on :8000? ({error})</p>
      ) : null}

      <TransactionsTable transactions={transactions} isDuplicate={isDuplicate} onSelect={setSelected} />

      {selected && (
        <TransactionDrawer
          transaction={selected}
          onClose={() => setSelected(null)}
          onRefund={handleRefund}
        />
      )}
    </>
  )
}
