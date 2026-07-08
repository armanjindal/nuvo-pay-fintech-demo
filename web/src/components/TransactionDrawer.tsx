import { useState } from 'react'
import { refundTransaction, type Transaction } from '../api'
import { BRAND_LABEL, date, money } from '../format'

// Detail panel with a Refund action for succeeded charges.
export default function TransactionDrawer({
  transaction,
  onClose,
  onRefunded,
}: {
  transaction: Transaction
  onClose: () => void
  onRefunded: (t: Transaction) => void
}) {
  const t = transaction
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const rows: [string, string][] = [
    ['Transaction ID', t.id],
    ['Amount', money(t.amount_cents, t.currency)],
    ['Status', t.status],
    ['Customer', t.customer_id],
    ['Merchant', t.merchant],
    ['Payment method', `${BRAND_LABEL[t.card_brand] ?? t.card_brand} •••• ${t.card_last4}`],
    ['Risk', t.fraud_flagged ? 'Flagged' : 'Normal'],
    ['Created', date(t.created_at)],
  ]

  async function doRefund() {
    setBusy(true)
    setError(null)
    try {
      const updated = await refundTransaction(t.id)
      onRefunded(updated)
      setConfirming(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <div className="drawer-amount">{money(t.amount_cents, t.currency)}</div>
            <span className={`badge badge-${t.status}`}>{t.status}</span>
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <dl className="detail">
          {rows.map(([k, v]) => (
            <div className="detail-row" key={k}>
              <dt>{k}</dt>
              <dd className="mono">{v}</dd>
            </div>
          ))}
        </dl>

        {t.status === 'succeeded' ? (
          <div className="drawer-actions">
            <button className="btn btn-danger" onClick={() => setConfirming(true)}>
              Refund
            </button>
          </div>
        ) : (
          <p className="drawer-note">This charge is {t.status} and can’t be refunded.</p>
        )}

        {error ? <p className="drawer-error">{error}</p> : null}

        {confirming ? (
          <div className="confirm-overlay" onClick={() => !busy && setConfirming(false)}>
            <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
              <h2 className="confirm-title">Refund this charge?</h2>
              <p className="confirm-body">
                You’re about to refund <strong>{money(t.amount_cents, t.currency)}</strong> to
                customer <strong className="mono">{t.customer_id}</strong>. This moves money and
                can’t be undone.
              </p>
              <div className="confirm-actions">
                <button className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={busy}>
                  Cancel
                </button>
                <button className="btn btn-danger" onClick={doRefund} disabled={busy}>
                  {busy ? 'Refunding…' : `Refund ${money(t.amount_cents, t.currency)}`}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  )
}
