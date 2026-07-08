import { useState } from 'react'
import { refundTransaction, type Transaction } from '../api'
import { BRAND_LABEL, date, money } from '../format'

// Detail panel. Support can refund a succeeded charge from here (KAN-4).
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

  const canRefund = t.status === 'succeeded'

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

        <div className="drawer-actions">
          {canRefund ? (
            <button className="btn-refund" onClick={() => setConfirming(true)} disabled={busy}>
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

      {confirming && (
        <div className="confirm-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="confirm-card">
            <h2 className="confirm-title">Refund this charge?</h2>
            <p className="confirm-body">
              You’re about to refund <strong>{money(t.amount_cents, t.currency)}</strong> to
              customer <strong className="mono">{t.customer_id}</strong>. This moves money and
              can’t be undone.
            </p>
            <div className="confirm-actions">
              <button className="btn-secondary" onClick={() => setConfirming(false)} disabled={busy}>
                Cancel
              </button>
              <button className="btn-refund" onClick={doRefund} disabled={busy}>
                {busy ? 'Refunding…' : `Refund ${money(t.amount_cents, t.currency)}`}
              </button>
            </div>
            {error ? <p className="error">{error}</p> : null}
          </div>
        </div>
      )}
    </div>
  )
}
