import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api, fmtINR, put } from '../api.js'

const EMPTY_VENDOR = { vendor_id: '', legal_name: '', aliases: '', gstin: '', bank_name: '', account_number: '', ifsc: '', status: 'active' }
const EMPTY_PO = { po_number: '', vendor_id: '', po_amount: '', gst_rate: 18, po_date: new Date().toISOString().slice(0, 10), description: '', status: 'open' }

function Modal({ title, sub, children, onClose }) {
  return (
    <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal"><h3>{title}</h3><div className="muted small">{sub}</div>{children}</div>
    </div>
  )
}

function VendorForm({ initial, isNew, onSaved, onClose }) {
  const [v, setV] = useState({ ...initial, aliases: Array.isArray(initial.aliases) ? initial.aliases.join(', ') : initial.aliases })
  const [err, setErr] = useState('')
  const set = k => e => setV({ ...v, [k]: e.target.value })
  async function save(e) {
    e.preventDefault(); setErr('')
    try {
      await put(`/api/vendors/${encodeURIComponent(v.vendor_id.trim())}`, { ...v, vendor_id: v.vendor_id.trim(), aliases: v.aliases.split(',').map(s => s.trim()).filter(Boolean) })
      onSaved()
    } catch (e2) { setErr(e2.message) }
  }
  return (
    <Modal title={isNew ? 'Add vendor' : `Edit ${v.vendor_id}`} sub="GSTIN is validated with its checksum. Bank details here are the only ones the process will pay to." onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label>Vendor ID<input required value={v.vendor_id} onChange={set('vendor_id')} disabled={!isNew} placeholder="V007" /></label>
        <label>Status<select value={v.status} onChange={set('status')}><option value="active">Active</option><option value="blocked">Blocked</option></select></label>
        <label className="full">Legal name<input required value={v.legal_name} onChange={set('legal_name')} /></label>
        <label className="full">Other names it uses (comma separated)<input value={v.aliases} onChange={set('aliases')} placeholder="Acme Pvt Ltd, Acme" /></label>
        <label className="full">GSTIN<input required value={v.gstin} onChange={set('gstin')} placeholder="29AAAAA0000A1Z5" /></label>
        <label>Bank<input value={v.bank_name} onChange={set('bank_name')} /></label>
        <label>IFSC<input value={v.ifsc} onChange={set('ifsc')} /></label>
        <label className="full">Account number<input value={v.account_number} onChange={set('account_number')} /></label>
        {err && <div className="err">{err}</div>}
        <div className="actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Save vendor</button></div>
      </form>
    </Modal>
  )
}

function POForm({ initial, isNew, vendors, onSaved, onClose }) {
  const [p, setP] = useState(initial)
  const [err, setErr] = useState('')
  const set = k => e => setP({ ...p, [k]: e.target.value })
  async function save(e) {
    e.preventDefault(); setErr('')
    try {
      await put(`/api/pos/${encodeURIComponent(p.po_number.trim())}`, { ...p, po_number: p.po_number.trim(), po_amount: Number(p.po_amount), gst_rate: Number(p.gst_rate) })
      onSaved()
    } catch (e2) { setErr(e2.message) }
  }
  return (
    <Modal title={isNew ? 'Add purchase order' : `Edit ${p.po_number}`} sub="PO value is before tax. The amount billed so far is kept by the process." onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label>PO number<input required value={p.po_number} onChange={set('po_number')} disabled={!isNew} placeholder="PO-2026-108" /></label>
        <label>Status<select value={p.status} onChange={set('status')}><option value="open">Open</option><option value="closed">Closed</option></select></label>
        <label className="full">Vendor<select required value={p.vendor_id} onChange={set('vendor_id')}>
          <option value="">Choose a vendor</option>{vendors.map(v => <option key={v.vendor_id} value={v.vendor_id}>{v.vendor_id} · {v.legal_name}</option>)}</select></label>
        <label>PO value, pre-tax (INR)<input required type="number" min="1" step="0.01" value={p.po_amount} onChange={set('po_amount')} /></label>
        <label>GST rate (%)<select value={p.gst_rate} onChange={set('gst_rate')}>{[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}</select></label>
        <label>PO date<input required type="date" value={p.po_date} onChange={set('po_date')} /></label>
        <label className="full">Description<input value={p.description} onChange={set('description')} /></label>
        {err && <div className="err">{err}</div>}
        <div className="actions"><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Save PO</button></div>
      </form>
    </Modal>
  )
}

export default function Reference() {
  const { notify, version } = useOutletContext()
  const [ref, setRef] = useState(null)
  const [edit, setEdit] = useState(null) // {kind:'vendor'|'po', data, isNew}
  const load = () => api('/api/reference').then(setRef).catch(e => notify(e.message))
  useEffect(() => { load() }, [version]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!ref) return <div className="card empty">Loading…</div>
  const saved = (msg) => { setEdit(null); load(); notify(msg) }

  return (
    <>
      <div className="page-head">
        <div><h1>Vendors and purchase orders</h1></div>
      </div>
      <div className="rules">
        <div className="card"><span className="label">Buyer</span><b>{ref.buyer.name}</b><span className="sub mono">GSTIN {ref.buyer.gstin}</span></div>
        <div className="card"><span className="label">PO tolerance</span><b>{ref.rules.tolerance_pct}% or {fmtINR(ref.rules.tolerance_abs)}</b><span className="sub">whichever is lower</span></div>
        <div className="card"><span className="label">Minimum confidence</span><b>{Math.round(ref.rules.min_confidence * 100)}%</b><span className="sub">below this, a person checks</span></div>
        <div className="card"><span className="label">Duplicate window</span><b>{ref.rules.near_dup_days} days</b><span className="sub">same vendor and amount</span></div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-head"><h2>Vendor master</h2><span className="muted small">{ref.vendors.length} vendors · the only bank accounts that get paid</span>
          <div className="right"><button className="btn primary sm" onClick={() => setEdit({ kind: 'vendor', data: EMPTY_VENDOR, isNew: true })}>Add vendor</button></div></div>
        <div className="scroll-x">
          <table className="t">
            <thead><tr><th>ID</th><th>Legal name</th><th>GSTIN</th><th>Bank</th><th>Status</th><th /></tr></thead>
            <tbody>{ref.vendors.map(v => (
              <tr key={v.vendor_id}>
                <td className="mono muted">{v.vendor_id}</td>
                <td><b>{v.legal_name}</b>{(v.aliases || []).length > 0 && <div className="sub">also: {v.aliases.join(' · ')}</div>}</td>
                <td className="mono">{v.gstin}</td>
                <td>{v.bank_name}<div className="sub mono">{v.account_number} · {v.ifsc}</div></td>
                <td><span className={`status ${v.status}`}>{v.status}</span></td>
                <td className="r"><button className="btn sm" onClick={() => setEdit({ kind: 'vendor', data: v, isNew: false })}>Edit</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h2>Purchase orders</h2><span className="muted small">value before tax · billed is summed from approved invoices</span>
          <div className="right"><button className="btn primary sm" onClick={() => setEdit({ kind: 'po', data: EMPTY_PO, isNew: true })}>Add PO</button></div></div>
        <div className="scroll-x">
          <table className="t">
            <thead><tr><th>PO</th><th>Vendor</th><th>Description</th><th className="r">Value</th><th className="r">GST</th><th>Date</th><th className="r">Billed</th><th>Status</th><th /></tr></thead>
            <tbody>{ref.pos.map(p => (
              <tr key={p.po_number}>
                <td className="mono"><b>{p.po_number}</b></td><td>{p.vendor_name}</td><td className="sub">{p.description}</td>
                <td className="r mono">{fmtINR(p.po_amount)}</td><td className="r">{p.gst_rate}%</td><td className="mono">{p.po_date}</td>
                <td className="r mono">{fmtINR(p.billed)}</td><td><span className={`status ${p.status}`}>{p.status}</span></td>
                <td className="r"><button className="btn sm" onClick={() => setEdit({ kind: 'po', data: { ...p }, isNew: false })}>Edit</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>

      {edit?.kind === 'vendor' && <VendorForm initial={edit.data} isNew={edit.isNew} onClose={() => setEdit(null)} onSaved={() => saved('Vendor saved')} />}
      {edit?.kind === 'po' && <POForm initial={edit.data} isNew={edit.isNew} vendors={ref.vendors} onClose={() => setEdit(null)} onSaved={() => saved('PO saved')} />}
    </>
  )
}
