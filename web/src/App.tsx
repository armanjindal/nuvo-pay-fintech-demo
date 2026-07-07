import { useState } from 'react'
import Sidebar, { type View } from './components/Sidebar'
import PaymentsView from './views/PaymentsView'
import RefundsView from './views/RefundsView'
import CustomersView from './views/CustomersView'
import DisputesView from './views/DisputesView'
import SettingsView from './views/SettingsView'
import './App.css'

export default function App() {
  const [view, setView] = useState<View>('payments')
  return (
    <div className="app">
      <Sidebar active={view} onNavigate={setView} />
      <main className="main">
        {view === 'payments' && <PaymentsView />}
        {view === 'refunds' && <RefundsView />}
        {view === 'customers' && <CustomersView />}
        {view === 'disputes' && <DisputesView />}
        {view === 'settings' && <SettingsView />}
      </main>
    </div>
  )
}
