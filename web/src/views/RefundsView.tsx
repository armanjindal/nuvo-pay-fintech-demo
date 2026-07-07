import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  EMPTY_FILTERS,
  fetchRefunds,
  fetchTransactions,
  refundTransaction,
  type Refund,
  type Transaction,
} from '../api'
import { BRAND_LABEL, date, money, time } from '../format'

const dupKey = (t: Transaction) => `${t.customer_id}|${t.merchant}|${t.amount_cents}|${t.card_last4}`

export default function RefundsView() {
  const [search, setSearch] = useState('')
  const [charges, setCharges] = useState<Transaction[]>([])
  const [refunds, setRefunds] = useState<Refund[]>([])
  const [pending, setPending] = useState<Transaction | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Only succeeded charges are refundable, so that's all we search over.
  const load = useCallback(() => {
    return Promise.all([
      fetchTransactions({ ...EMPTY_FILTERS, status: 'succeeded', search }),
      fetchRefunds(),
    ])
      .then(([txns, rfs]) => {
        setCharges(txns)
        setRefunds(rfs)
      })
      .catch((e) => setError(String(e)))
  }, [search])

  useEffect(() => {
    load()
  }, [load])

  // Flag the duplicate pairs the agent is chasing, same rule as the Payments view.
  const isDuplicate = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of charges) counts.set(dupKey(t), (counts.get(dupKey(t)) ?? 0) + 1)
    return (t: Transaction) => (counts.get(dupKey(t)) ?? 0) > 1
  }, [charges])

  const confirmRefund = async () => {
    if (!pending) return
    setBusy(true)
    setError(null)
    try {
      await refundTransaction(pending.id)
      setPending(null)
      await load()
    } catch (e) {
      // Clear API detail like "cannot refund a refunded transaction".
      setError(e instanceof Error ? e.message : String(e))
      setPending(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <header className="view-header">
        <h1>Refunds</h1>
        <p className="view-sub">Find a charge and refund it — no engineering escalation needed</p>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <div className="filters">
        <input
          className="search"
          type="text"
          placeholder="Search by customer or merchant…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className="txn-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Customer</th>
              <th>Merchant</th>
              <th className="num">Amount</th>
              <th>Payment method</th>
              <th className="num">Action</th>
            </tr>
          </thead>
          <tbody>
            {charges.map((t) => (
              <tr key={t.id} className={isDuplicate(t) ? 'is-duplicate' : ''}>
                <td className="mono">{time(t.created_at)}</td>
                <td className="mono">{t.customer_id}</td>
                <td>{t.merchant}</td>
                <td className="num mono">{money(t.amount_cents, t.currency)}</td>
                <td className="method">
                  <span className={`brand brand-${t.card_brand}`}>
                    {BRAND_LABEL[t.card_brand] ?? t.card_brand}
                  </span>
                  <span className="mono dim">•••• {t.card_last4}</span>
                  {isDuplicate(t) ? <span className="badge badge-duplicate">duplicate</span> : null}
                </td>
                <td className="num">
                  <button className="refund-btn" onClick={() => setPending(t)}>
                    Refund
                  </button>
                </td>
              </tr>
            ))}
            {charges.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty">
                  No refundable charges match this search.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <h2 className="section-title">Refund history</h2>
      <div className="table-wrap">
        <table className="txn-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Transaction</th>
              <th>Customer</th>
              <th>Merchant</th>
              <th className="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {refunds.map((r) => (
              <tr key={r.id}>
                <td className="mono">{date(r.created_at)}</td>
                <td className="mono">{r.transaction_id}</td>
                <td className="mono">{r.customer_id}</td>
                <td>{r.merchant}</td>
                <td className="num mono">{money(r.amount_cents, r.currency)}</td>
              </tr>
            ))}
            {refunds.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty">
                  No refunds issued yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {pending ? (
        <div className="modal-overlay" onClick={() => !busy && setPending(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Refund this charge?</h2>
            <p className="modal-sub">This can’t be undone.</p>
            <dl className="detail">
              <div className="detail-row">
                <dt>Amount</dt>
                <dd className="mono">{money(pending.amount_cents, pending.currency)}</dd>
              </div>
              <div className="detail-row">
                <dt>Customer</dt>
                <dd className="mono">{pending.customer_id}</dd>
              </div>
              <div className="detail-row">
                <dt>Merchant</dt>
                <dd className="mono">{pending.merchant}</dd>
              </div>
            </dl>
            <div className="modal-actions">
              <button className="btn" onClick={() => setPending(null)} disabled={busy}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={confirmRefund} disabled={busy}>
                {busy ? 'Refunding…' : `Refund ${money(pending.amount_cents, pending.currency)}`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
