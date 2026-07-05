export default function DisputesView() {
  return (
    <>
      <header className="view-header">
        <h1>Disputes</h1>
        <p className="view-sub">Chargebacks and cardholder inquiries</p>
      </header>
      <div className="empty-state">
        <div className="empty-check">✓</div>
        <h2>No open disputes</h2>
        <p>Disputes raised by cardholders will show up here for review.</p>
      </div>
    </>
  )
}
