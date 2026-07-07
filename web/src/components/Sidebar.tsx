export type View = 'payments' | 'refunds' | 'customers' | 'disputes' | 'settings'

// Minimal inline icons so we stay free of an icon library.
const ICONS: Record<View, React.ReactNode> = {
  payments: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <rect x="1.5" y="3" width="13" height="10" rx="2" />
      <line x1="1.5" y1="6.5" x2="14.5" y2="6.5" />
    </svg>
  ),
  refunds: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M3.5 7.5l-2-2 2-2" />
      <path d="M1.5 5.5h8a4 4 0 0 1 0 8H5" />
    </svg>
  ),
  customers: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="6" cy="5.5" r="2.5" />
      <path d="M1.5 14c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" />
      <path d="M11 4a2.2 2.2 0 0 1 0 4.3" />
    </svg>
  ),
  disputes: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 1.5l5.5 2v3.5c0 3.5-2.5 5.3-5.5 7-3-1.7-5.5-3.5-5.5-7V3.5z" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="8" cy="8" r="2.2" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M13 3l-1.5 1.5M4.5 11.5L3 13" />
    </svg>
  ),
}

const NAV: { id: View; label: string }[] = [
  { id: 'payments', label: 'Payments' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'customers', label: 'Customers' },
  { id: 'disputes', label: 'Disputes' },
  { id: 'settings', label: 'Settings' },
]

export default function Sidebar({ active, onNavigate }: { active: View; onNavigate: (v: View) => void }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">N</span>
        <span className="brand-name">NovaPay</span>
      </div>
      <nav className="nav">
        {NAV.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${active === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="nav-icon">{ICONS[item.id]}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span className="mode-badge">
          <span className="mode-dot" /> Live mode
        </span>
      </div>
    </aside>
  )
}
