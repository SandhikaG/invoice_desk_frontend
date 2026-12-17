import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { API, LABEL, api, fmtINR, fmtTime } from '../api.js'

export default function Dashboard() {
  const { notify, version } = useOutletContext()
  const [runs, setRuns] = useState(null) // null = still loading
  const [ref, setRef] = useState(null)
  const [filter, setFilter] = useState('all')
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([api('/api/runs'), api('/api/reference')]).then(([r, f]) => { setRuns(r); setRef(f) }).catch(e => notify(e.message))
  }, [notify, version])

  const loading = runs === null
  const all = runs || []
  const done = all.filter(r => r.status === 'done')
  const n = done.length || 1
  const c = k => done.filter(r => r.decision === k).length
  const value = done.filter(r => r.decision === 'approve').reduce((a, r) => a + (r.total || 0), 0)
  const held = done.filter(r => r.decision !== 'approve').reduce((a, r) => a + (r.total || 0), 0)
  const shown = filter === 'all' ? all : all.filter(r => r.decision === filter)

  const kpis = [
    ['Invoices processed', done.length, <div className="mix" key="m"><i style={{ width: `${c('approve') / n * 100}%`, background: 'var(--good)' }} /><i style={{ width: `${c('review') / n * 100}%`, background: '#e8a23a' }} /><i style={{ width: `${c('reject') / n * 100}%`, background: 'var(--bad)' }} /></div>],
    ['Approved', c('approve'), <div className="s" key="s">{done.length ? Math.round(c('approve') / n * 100) : 0}% straight through</div>],
    ['Needs review', c('review'), <div className="s" key="s">waiting for a person</div>],
    ['Rejected', c('reject'), <div className="s" key="s">not payable as sent</div>],
    ['Value approved', fmtINR(value), <div className="s" key="s">incl. GST</div>],
    ['Value held or stopped', fmtINR(held), <div className="s" key="s">in review or rejected</div>],
  ]

  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1></div>
      </div>
      <div className="kpis">{kpis.map(([l, v, s]) => <div className="card kpi" key={l}><div className="l">{l}</div><div className="v">{loading ? <span className="muted">…</span> : v}</div>{s}</div>)}</div>
      <div className="two-col">
        <div className="card">
          <div className="card-head"><h2>Run history</h2>
            <div className="right"><select className="btn sm" value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="all">All decisions</option><option value="approve">Approved</option><option value="review">Needs review</option><option value="reject">Rejected</option>
            </select>
            <a className="btn sm" href={`${API}/api/export/runs.csv?decision=${filter}`} download
              title="Download these invoices as a CSV file for the payment run or ERP">Export CSV</a></div></div>
          <div className="scroll-x">
            <table className="t">
              <thead><tr><th>#</th><th>Vendor and invoice</th><th className="r">Amount</th><th>Decision</th><th>Main reason</th></tr></thead>
              <tbody>
                {shown.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 32, textAlign: 'center' }}>{loading ? 'Loading…' : 'No runs yet.'}</td></tr>}
                {shown.map(r => (
                  <tr key={r.id} className="click" onClick={() => navigate(`/run/${r.id}`)}>
                    <td className="mono muted">{r.id}</td>
                    <td><b>{r.vendor_name || '—'}</b><div className="sub"><span className="mono">{r.invoice_number || r.filename}</span>{r.po_number ? ` · ${r.po_number}${r.po_inferred ? ' (suggested)' : ''}` : ''} · {fmtTime(r.created_at)}</div></td>
                    <td className="r mono">{fmtINR(r.total)}</td>
                    <td>{r.status === 'done'
                      ? <><span className={`pill ${r.decision}`}>{LABEL[r.decision]}</span>{r.override && <div className="sub" style={{ marginTop: 4 }}>by reviewer</div>}</>
                      : <span className="pill running">Processing</span>}</td>
                    <td className="sub" style={{ maxWidth: 340 }}><div className="clamp">{r.override ? `Reviewer: ${r.override.reason}` : r.headline}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Purchase order balances</h2><span className="right muted small">billed vs PO value</span></div>
          <div className="scroll-x">
            <table className="t">
              <thead><tr><th>PO</th><th>Billed</th></tr></thead>
              <tbody>{(ref?.pos || []).map(p => {
                const pc = p.billed / p.po_amount * 100
                return (
                  <tr key={p.po_number}>
                    <td><b className="mono">{p.po_number}</b><div className="sub">{p.vendor_name}</div></td>
                    <td><span className="mono">{fmtINR(p.billed)}</span> <span className="sub">of {fmtINR(p.po_amount)}</span>
                      <div className={`bar ${pc > 100.5 ? 'over' : pc >= 99.5 ? 'full' : ''}`}><i style={{ width: `${Math.min(pc, 100)}%` }} /></div>
                      <div className="sub" style={{ marginTop: 4 }}>{p.remaining >= 0 ? `${fmtINR(p.remaining)} left` : `${fmtINR(-p.remaining)} over the PO`}</div></td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
