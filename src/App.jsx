import { useCallback, useEffect, useRef, useState } from 'react'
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

  // The free hosting plan puts the backend to sleep when idle; the first request then takes up to a minute.
  // If health hasn't answered within 3 seconds, say so instead of showing empty pages.
  const [waking, setWaking] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setWaking(true), 3000)
    api('/api/health').then(setHealth).catch(() => setHealth({ database: 'Backend not reachable', down: true }))
      .finally(() => { clearTimeout(t); setWaking(false) })
    refreshCount()
    return () => clearTimeout(t)
  }, [refreshCount])

  // "Reset demo" opens a confirmation dialog (with a PIN field when the server sets RESET_PIN).
  // reset() resolves true once the reset is done, false if cancelled.
  const [resetOpen, setResetOpen] = useState(false)
  const resolver = useRef(null)
  const reset = useCallback(() => new Promise(res => { resolver.current = res; setResetOpen(true) }), [])
  const closeReset = (ok) => { setResetOpen(false); resolver.current?.(ok); resolver.current = null }
  const doReset = async (pin) => {
    await post('/api/reset', pin ? { pin } : {})
    setVersion(v => v + 1)
    refreshCount()
    notify('Demo reset: ledger cleared, starting data restored')
    closeReset(true)
  }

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
          {waking && <div className="notice waking"><span className="spin" /><div className="grow"><b>Waking up the server.</b> It sleeps when idle on the free hosting plan, so the first load takes up to a minute. Everything appears as soon as it's ready.</div></div>}
          {health?.down && <div className="notice waking bad"><div className="grow"><b>The server isn't responding.</b> Refresh in a minute; if it persists, the backend may be down.</div></div>}
          <Outlet context={{ refreshCount, notify, version, reset }} />
        </div>
      </main>
      <div className={'toast' + (toast ? ' on' : '')}>{toast}</div>
      {resetOpen && <ResetModal needPin={!!health?.reset_pin_required} onCancel={() => closeReset(false)} onReset={doReset} />}
    </div>
  )
}

function ResetModal({ needPin, onCancel, onReset }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])
  const go = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await onReset(pin.trim()) } catch (x) { setErr(x.message); setBusy(false) }
  }
  return (
    <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && onCancel()}>
      <div className="modal reset-modal">
        <h3>Reset the demo?</h3>
        <div className="muted small">This clears every processed invoice and restores the starting vendors and purchase orders.</div>
        <form className="form one" onSubmit={go}>
          {needPin && <label className="full">Reset PIN
            <input autoFocus type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={e => setPin(e.target.value)} />
          </label>}
          {err && <div className="err">{err}</div>}
          <div className="actions">
            <button type="button" className="btn" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn bad" disabled={busy || (needPin && !pin.trim())}>{busy ? 'Resetting…' : 'Reset demo'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
