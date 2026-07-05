import type { Transaction } from '../api'
import { BRAND_LABEL, money, time } from '../format'

type Props = {
  transactions: Transaction[]
  isDuplicate: (t: Transaction) => boolean
  onSelect: (t: Transaction) => void
}

export default function TransactionsTable({ transactions, isDuplicate, onSelect }: Props) {
  return (
    <div className="table-wrap">
      <table className="txn-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Customer</th>
            <th>Merchant</th>
            <th className="num">Amount</th>
            <th>Payment method</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => {
            const dup = isDuplicate(t)
            return (
              <tr key={t.id} className={dup ? 'is-duplicate' : ''} onClick={() => onSelect(t)}>
                <td className="mono">{time(t.created_at)}</td>
                <td className="mono">{t.customer_id}</td>
                <td>{t.merchant}</td>
                <td className="num mono">{money(t.amount_cents, t.currency)}</td>
                <td className="method">
                  <span className={`brand brand-${t.card_brand}`}>
                    {BRAND_LABEL[t.card_brand] ?? t.card_brand}
                  </span>
                  <span className="mono dim">•••• {t.card_last4}</span>
                </td>
                <td>
                  <span className={`badge badge-${t.status}`}>{t.status}</span>
                  {t.fraud_flagged ? <span className="badge badge-flagged">flagged</span> : null}
                  {dup ? <span className="badge badge-duplicate">duplicate</span> : null}
                </td>
              </tr>
            )
          })}
          {transactions.length === 0 ? (
            <tr>
              <td colSpan={6} className="empty">
                No transactions match these filters.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}
