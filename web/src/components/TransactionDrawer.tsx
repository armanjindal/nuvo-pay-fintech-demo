import { useState } from 'react'
import type { Transaction } from '../api'
import { BRAND_LABEL, date, money } from '../format'
import ConfirmModal from './ConfirmModal'

// Detail panel. Support can refund a succeeded charge from here.
export default function TransactionDrawer({
  transaction,
  onClose,
  onRefund,
}: {
  transaction: Transaction
  onClose: () => void
  onRefund: (id: string) => Promise<void>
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
      await onRefund(t.id)
      setConfirming(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setConfirming(false)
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
            <button className="btn btn-danger" onClick={() => setConfirming(true)}>
              Refund
            </button>
          ) : (
            <p className="drawer-note">This charge was already refunded and can’t be refunded again.</p>
          )}
          {error ? <p className="error">{error}</p> : null}
        </div>
      </aside>

      {confirming && (
        <ConfirmModal
          title="Refund this charge?"
          confirmLabel="Refund"
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={doRefund}
        >
          <p>
            You’re about to refund <strong>{money(t.amount_cents, t.currency)}</strong> to customer{' '}
            <strong className="mono">{t.customer_id}</strong>.
          </p>
          <p className="modal-caution">This moves money and can’t be undone from the console.</p>
        </ConfirmModal>
      )}
    </div>
  )
}
