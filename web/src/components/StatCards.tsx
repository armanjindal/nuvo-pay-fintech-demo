import type { Metrics } from '../api'
import { money } from '../format'

export default function StatCards({ metrics }: { metrics: Metrics }) {
  const cards = [
    { label: 'Gross volume', value: money(metrics.gross_volume_cents) },
    { label: 'Transactions', value: metrics.total.toLocaleString() },
    { label: 'Succeeded', value: metrics.succeeded.toLocaleString() },
    { label: 'Refunded', value: metrics.refunded.toLocaleString() },
    { label: 'Flagged', value: metrics.flagged.toLocaleString() },
    { label: 'Duplicate charges', value: metrics.duplicates.toLocaleString(), alert: true },
  ]
  return (
    <section className="stats">
      {cards.map((c) => (
        <div key={c.label} className={`stat ${c.alert ? 'stat-alert' : ''}`}>
          <div className="stat-value">{c.value}</div>
          <div className="stat-label">{c.label}</div>
        </div>
      ))}
    </section>
  )
}
