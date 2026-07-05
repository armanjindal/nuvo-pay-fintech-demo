import { useEffect, useState } from 'react'
import { fetchCustomers, type Customer } from '../api'
import { money } from '../format'

export default function CustomersView() {
  const [customers, setCustomers] = useState<Customer[]>([])

  useEffect(() => {
    fetchCustomers()
      .then(setCustomers)
      .catch(() => {})
  }, [])

  return (
    <>
      <header className="view-header">
        <h1>Customers</h1>
        <p className="view-sub">Ranked by total volume</p>
      </header>
      <div className="table-wrap">
        <table className="txn-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th className="num">Transactions</th>
              <th className="num">Total volume</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.customer_id}>
                <td className="mono">{c.customer_id}</td>
                <td className="num mono">{c.txn_count}</td>
                <td className="num mono">{money(c.total_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
