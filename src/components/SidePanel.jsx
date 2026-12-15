import { useState } from 'react'
import { API, fmtINR } from '../api.js'

function Row({ k, label, val, conf }) {
  const c = conf[k]
  return (
    <div className="frow">
      <div className="k">{label}</div>
      <div className="v">{val == null || val === '' ? '—' : val}</div>
      {c != null
        ? <div className={`conf ${c < 0.8 ? 'low' : ''}`} title={`Confidence ${Math.round(c * 100)}%`}><i style={{ width: `${Math.round(c * 100)}%` }} /></div>
        : <span />}
    </div>
  )
}

function Fields({ fields, method }) {
  if (!fields) return <div className="empty">The fields appear here as soon as they are extracted.</div>
  const f = fields
  const conf = f.confidence || {}
  const tax = (f.taxes || []).map(t => `${t.type} ${t.rate}%: ${fmtINR(t.amount)}`).join(' · ') ||
    (f.tax_inclusive_rate ? `Included at ${f.tax_inclusive_rate}%` : null)
  const L = f._llm
  return (
    <div className="fields">
      <p className="muted small" style={{ margin: '12px 0 4px' }}>Read by <b>{method}</b>. The bar shows how confident the reading is.</p>
      <Row k="vendor_name" label="Vendor" val={f.vendor_name} conf={conf} />
      <Row k="vendor_gstin" label="Vendor GSTIN" val={f.vendor_gstin} conf={conf} />
      <Row k="buyer_gstin" label="Billed to GSTIN" val={f.buyer_gstin} conf={conf} />
      <Row k="invoice_number" label="Invoice no." val={f.invoice_number} conf={conf} />
      <Row k="invoice_date" label="Invoice date" val={f.invoice_date} conf={conf} />
      <Row k="po_number" label="PO reference" val={f.po_number || 'not on invoice'} conf={conf} />
      <Row k="subtotal" label="Subtotal" val={f.subtotal != null ? fmtINR(f.subtotal) : null} conf={conf} />
      <Row k="taxes" label="Tax" val={tax} conf={conf} />
      <Row k="total" label="Total" val={f.total != null ? fmtINR(f.total) : null} conf={conf} />
      <Row k="bank_account" label="Bank account" val={f.bank_account ? `${f.bank_name ? f.bank_name + ' · ' : ''}${f.bank_account}` : null} conf={conf} />
      <Row k="ifsc" label="IFSC" val={f.ifsc} conf={conf} />
      {(f.line_items || []).length > 0 && (
        <table className="items"><thead><tr><th>Line item</th><th className="r">Qty</th><th className="r">Rate</th><th className="r">Amount</th></tr></thead>
          <tbody>{f.line_items.map((i, n) => (
            <tr key={n}><td>{i.description}</td><td className="r">{i.quantity}</td><td className="r">{fmtINR(i.rate)}</td><td className="r">{fmtINR(i.amount)}</td></tr>
          ))}</tbody></table>
      )}
      {L && (
        <details className="llm"><summary>What was sent to Claude and what came back</summary>
          <dl className="kv"><dt>Model</dt><dd>{L.model}</dd><dt>Latency</dt><dd>{L.latency_ms} ms</dd>
            <dt>Tokens in / out</dt><dd>{L.input_tokens ?? '?'} / {L.output_tokens ?? '?'}</dd><dt>Page images sent</dt><dd>{L.images_sent}</dd></dl>
          <div className="label" style={{ marginTop: 12 }}>System prompt</div><pre className="code">{L.system_prompt}</pre>
          <div className="label">Prompt (invoice text included)</div><pre className="code">{L.prompt}</pre>
          <div className="label">Raw model response</div><pre className="code">{L.raw_response}</pre>
        </details>
      )}
    </div>
  )
}

export default function SidePanel({ run }) {
  const [tab, setTab] = useState('pdf')
  return (
    <div className="card">
      <div className="tabs">
        <button className={tab === 'pdf' ? 'on' : ''} onClick={() => setTab('pdf')}>Invoice PDF</button>
        <button className={tab === 'fields' ? 'on' : ''} onClick={() => setTab('fields')}>Extracted fields</button>
      </div>
      {tab === 'pdf' && <iframe className="pdf" key={run.id} title="Invoice PDF" src={`${API}/api/runs/${run.id}/file#view=FitH`} />}
      {tab === 'fields' && <Fields fields={run.fields} method={run.method} />}
    </div>
  )
}
