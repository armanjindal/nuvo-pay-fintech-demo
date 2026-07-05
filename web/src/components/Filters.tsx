import type { Filters } from '../api'
import { BRAND_LABEL } from '../format'

export default function FiltersBar({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (f: Filters) => void
}) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  return (
    <div className="filters">
      <input
        className="search"
        placeholder="Search customer or merchant…"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
      />
      <select value={filters.status} onChange={(e) => set({ status: e.target.value })}>
        <option value="">All statuses</option>
        <option value="succeeded">Succeeded</option>
        <option value="refunded">Refunded</option>
      </select>
      <select value={filters.card_brand} onChange={(e) => set({ card_brand: e.target.value })}>
        <option value="">All cards</option>
        {Object.entries(BRAND_LABEL).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <label className="toggle">
        <input
          type="checkbox"
          checked={filters.flagged}
          onChange={(e) => set({ flagged: e.target.checked })}
        />
        Flagged only
      </label>
    </div>
  )
}
