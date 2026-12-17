import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { api, fmtINR, post } from '../api.js'

function Card({ r, onDone, notify }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  async function act(action) {
    setBusy(true)
    try {
      await post(`/api/runs/${r.id}/override`, { action, reason })
      notify(action === 'approve' ? 'Approved: the PO balance now includes this invoice' : 'Rejected')
      onDone()
    } catch (e) { notify(e.message) } finally { setBusy(false) }
  }
  const steps = (r.next_action || '').split(/ (?=\d\. )/)
  return (
    <div className="card rcard">
      <div className="top">
        <span className="pill review">Needs review</span>
        <b style={{ fontSize: '1.05rem' }}>{r.vendor_name}</b>
        <span className="sub mono">{r.invoice_number} · {fmtINR(r.total)}{r.po_number ? ` · ${r.po_number}${r.po_inferred ? ' (suggested)' : ''}` : ''}</span>
        <Link className="btn sm" style={{ marginLeft: 'auto' }} to={`/run/${r.id}`}>Open run #{r.id}</Link>
      </div>
      <div className="q">{r.headline}</div>
      <div className="act"><div className="label" style={{ marginBottom: 4 }}>What to check</div>{steps.map((s, i) => <div key={i}>{s}</div>)}</div>
      <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for your decision (required, saved to the audit trail)" />
      <div className="btns">
        <button className="btn bad" disabled={busy} onClick={() => act('reject')}>Reject</button>
        <button className="btn good" disabled={busy} onClick={() => act('approve')}>Approve</button>
      </div>
    </div>
  )
}

export default function Review() {
  const { refreshCount, notify, version } = useOutletContext()
  const [runs, setRuns] = useState(null) // null = still loading
  const load = useCallback(() => {
    api('/api/runs').then(rs => setRuns(rs.filter(r => r.status === 'done' && r.decision === 'review'))).catch(e => notify(e.message))
    refreshCount()
  }, [notify, refreshCount])
  useEffect(load, [load, version])

  return (
    <>
      <div className="page-head">
        <div><h1>Review queue</h1></div>
      </div>
      <div className="rq">
        {runs === null
          ? <div className="card empty">Loading…</div>
          : runs.length === 0
          ? <div className="card empty"><h3>Nothing waiting</h3>Invoices that need a person land here with the exact question to answer.</div>
          : runs.map(r => <Card key={r.id} r={r} onDone={load} notify={notify} />)}
      </div>
    </>
  )
}
