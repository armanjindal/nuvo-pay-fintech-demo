import { useCallback, useEffect, useMemo, useState } from 'react'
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

  const reload = useCallback(
    () =>
      Promise.all([fetchTransactions(filters), fetchMetrics()])
        .then(([txns, m]) => {
          setTransactions(txns)
          setMetrics(m)
          setError(null)
        })
        .catch((e) => setError(String(e))),
    [filters],
  )

  // Refetch when filters change, then poll every 3s so the table feels live.
  useEffect(() => {
    reload()
    const id = setInterval(reload, 3000)
    return () => clearInterval(id)
  }, [reload])

  // Issue the refund, then refresh: the drawer badge updates from the POST response and
  // the table + dashboard numbers refresh immediately rather than on the next poll.
  const handleRefund = async (t: Transaction) => {
    const updated = await refundTransaction(t.id)
    setSelected(updated)
    await reload()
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
