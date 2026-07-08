import { useState } from 'react'
import type { Transaction } from '../api'
import { BRAND_LABEL, date, money } from '../format'

// Detail panel with a Refund action for succeeded charges. The POST lives in the parent
// view; this component only asks for confirmation and reports the outcome.
export default function TransactionDrawer({
  transaction,
  onClose,
  onRefund,
}: {
  transaction: Transaction
  onClose: () => void
  onRefund: (t: Transaction) => Promise<void>
}) {
  const t = transaction
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const canRefund = t.status === 'succeeded'

  const confirmRefund = async () => {
    setBusy(true)
    setErr(null)
    try {
      await onRefund(t)
      setConfirming(false)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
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
            <button className="btn btn-refund" onClick={() => setConfirming(true)}>
              Refund
            </button>
          ) : (
            <p className="drawer-note">This charge has been refunded.</p>
          )}
        </div>
      </aside>

      {confirming && (
        <div className="confirm-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="confirm-box" role="alertdialog" aria-modal="true">
            <h2 className="confirm-title">Refund this charge?</h2>
            <p className="confirm-body">
              You’re about to refund <strong>{money(t.amount_cents, t.currency)}</strong> to{' '}
              <strong>{t.customer_id}</strong>. This moves money and can’t be undone.
            </p>
            {err && <p className="confirm-error">{err}</p>}
            <div className="confirm-actions">
              <button className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={busy}>
                Cancel
              </button>
              <button className="btn btn-refund" onClick={confirmRefund} disabled={busy}>
                {busy ? 'Refunding…' : `Refund ${money(t.amount_cents, t.currency)}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
