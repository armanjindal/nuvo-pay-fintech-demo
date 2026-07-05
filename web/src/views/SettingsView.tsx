export default function SettingsView() {
  const rows: [string, string][] = [
    ['Account', 'NovaPay, Inc.'],
    ['Environment', 'Live'],
    ['Region', 'us-east-1'],
    ['API version', '2026-06-01'],
    ['Statement descriptor', 'NOVAPAY'],
    ['Default currency', 'USD'],
  ]
  return (
    <>
      <header className="view-header">
        <h1>Settings</h1>
        <p className="view-sub">Account configuration</p>
      </header>
      <div className="settings-card">
        <dl className="detail">
          {rows.map(([k, v]) => (
            <div className="detail-row" key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  )
}
