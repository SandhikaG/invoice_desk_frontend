import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api, post } from './api.js'
import { IconChart, IconDb, IconInbox, IconPlay, IconUpload } from './icons.jsx'

export default function App() {
  const [health, setHealth] = useState(null)
  const [reviewCount, setReviewCount] = useState(0)
  const [toast, setToast] = useState('')
  const [version, setVersion] = useState(0) // bumps after a reset so pages reload
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const refreshCount = useCallback(async () => {
    try {
      const runs = await api('/api/runs')
      setReviewCount(runs.filter(r => r.status === 'done' && r.decision === 'review').length)
    } catch { /* backend not up yet */ }
  }, [])

  const notify = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(''), 2600) }, [])

  useEffect(() => {
    api('/api/health').then(setHealth).catch(() => setHealth({ database: 'Backend not reachable', down: true }))
    refreshCount()
  }, [refreshCount])

  const reset = useCallback(async () => {
    if (!window.confirm('Clear all runs and restore the starting vendors and POs?')) return false
    await post('/api/reset', {})
    setVersion(v => v + 1)
    refreshCount()
    notify('Demo reset: ledger cleared, starting data restored')
    return true
  }, [notify, refreshCount])

  const on = ({ isActive }) => (isActive ? 'on' : '')
  const dbOk = health && !health.down && !String(health.database).startsWith('In-memory')

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><svg viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.7"><path d="M4 2.5h6l2.5 2.5v8.5H4z" /><path d="M6.4 8.6l1.5 1.5 2.6-3" /></svg></div>
          <div><b>Invoice Desk</b></div>
        </div>
        <nav className="nav">
          <NavLink to="/" end className={({ isActive }) => (isActive || pathname.startsWith('/run') ? 'on' : '')}><IconUpload />Process invoice</NavLink>
          <NavLink to="/demo" className={on}><IconPlay />Demo invoices</NavLink>
          <NavLink to="/dashboard" className={on}><IconChart />Dashboard</NavLink>
          <NavLink to="/review" className={on}><IconInbox />Review queue{reviewCount > 0 && <span className="count">{reviewCount}</span>}</NavLink>
          <NavLink to="/reference" className={on}><IconDb />Vendors and POs</NavLink>
        </nav>
        <div className="side-foot">
          <div className="db" title={health?.database_error || ''}><span className={'dot' + (dbOk ? '' : ' off')} />{health?.database ?? 'Connecting…'}</div>
          <button className="btn sm" onClick={async () => { if (await reset()) navigate('/demo') }}>Reset demo</button>
        </div>
      </aside>
      <main className="main">
        <div className="container">
          <Outlet context={{ refreshCount, notify, version, reset }} />
        </div>
      </main>
      <div className={'toast' + (toast ? ' on' : '')}>{toast}</div>
    </div>
  )
}
