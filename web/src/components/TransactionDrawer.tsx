import { useState } from 'react'
import { refundTransaction, type Transaction } from '../api'
import { BRAND_LABEL, date, money } from '../format'

// Transaction detail panel, with a Refund action for support agents.
export default function TransactionDrawer({
  transaction,
  onClose,
  onRefunded,
}: {
  transaction: Transaction
  onClose: () => void
  onRefunded: (updated: Transaction) => void
}) {
  const t = transaction
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canRefund = t.status === 'succeeded'

  async function doRefund() {
    setBusy(true)
    setError(null)
    try {
      const updated = await refundTransaction(t.id)
      setConfirming(false)
      onRefunded(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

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

        <div className="drawer-actions">
          {canRefund ? (
            <button className="btn-refund" onClick={() => setConfirming(true)}>
              Refund
            </button>
          ) : (
            <p className="drawer-note">
              This charge is {t.status} and can’t be refunded.
            </p>
          )}
          {error ? <p className="error">{error}</p> : null}
        </div>
      </aside>

      {confirming ? (
        <div className="confirm-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="confirm-dialog" role="alertdialog" aria-modal="true">
            <h2>Refund this charge?</h2>
            <p className="confirm-lead">This moves money back to the customer and can’t be undone.</p>
            <dl className="confirm-detail">
              <div className="detail-row">
                <dt>Amount</dt>
                <dd className="mono">{money(t.amount_cents, t.currency)}</dd>
              </div>
              <div className="detail-row">
                <dt>Customer</dt>
                <dd className="mono">{t.customer_id}</dd>
              </div>
            </dl>
            {error ? <p className="error">{error}</p> : null}
            <div className="confirm-buttons">
              <button className="btn-cancel" onClick={() => setConfirming(false)} disabled={busy}>
                Cancel
              </button>
              <button className="btn-refund" onClick={doRefund} disabled={busy}>
                {busy ? 'Refunding…' : `Refund ${money(t.amount_cents, t.currency)}`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
