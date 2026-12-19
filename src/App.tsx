import { AuthProvider, useAuth } from './auth/AuthContext'
import Dashboard from './Dashboard'
import { LoginPage } from './pages/LoginPage'
import { Loading } from './components/States'

function Gate() {
  const { status } = useAuth()
  if (status === 'loading') return <div className="min-h-screen grid place-items-center bg-app"><Loading label="Checking session…" /></div>
  return status === 'authed' ? <Dashboard /> : <LoginPage />
}

export default function App() {
  return <AuthProvider><Gate /></AuthProvider>
}
