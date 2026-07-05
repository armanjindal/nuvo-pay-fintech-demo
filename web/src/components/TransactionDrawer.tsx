import type { Transaction } from '../api'
import { BRAND_LABEL, date, money } from '../format'

// Read-only detail panel. The refund action for PAY-142 gets added here in Beat 1.
export default function TransactionDrawer({
  transaction,
  onClose,
}: {
  transaction: Transaction
  onClose: () => void
}) {
  const t = transaction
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
      </aside>
    </div>
  )
}
