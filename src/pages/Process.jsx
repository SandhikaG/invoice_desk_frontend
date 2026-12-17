import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { LABEL, api, fmtINR, fmtTime } from '../api.js'
import { IconUpload } from '../icons.jsx'
import RunView from '../components/RunView.jsx'
import PdfModal from '../components/PdfModal.jsx'
import useRun from '../useRun.js'

const FLOW = [
  { title: 'Read the invoice', text: 'Store the PDF, read its text (OCR for scans) and pull out the fields: vendor, GSTIN, invoice number, amounts, tax, bank details.', tools: 'pdfplumber · Tesseract OCR · Claude (optional) or rules parser' },
  { title: 'Check it', text: 'Validate the maths and dates, match the vendor and bank details, check the PO balance, look for duplicates and check the GST.', tools: 'Python rules · RapidFuzz · MongoDB ledger' },
  { title: 'Decide', text: 'Fixed rules pick one outcome: Approve, Needs review or Reject, with the reason, the next step and a note for the vendor.', tools: 'Rules engine: the most serious issue wins' },
]

function Upload() {
  const navigate = useNavigate()
  const { notify, version } = useOutletContext()
  const [over, setOver] = useState(false)
  const [recent, setRecent] = useState(null) // null = still loading
  const [pending, setPending] = useState(null) // chosen file, shown for preview before processing
  const [busy, setBusy] = useState(false)
  const fileRef = useRef()
  const starting = useRef(false)

  useEffect(() => { api('/api/runs').then(r => setRecent(r.slice(0, 6))).catch(() => {}) }, [version])

  function choose(file) {
    if (!file) return
    if (file.type && file.type !== 'application/pdf') { notify('Please choose a PDF file'); return }
    setPending({ file, url: URL.createObjectURL(file) })
  }
  function closePreview() {
    if (pending) URL.revokeObjectURL(pending.url)
    setPending(null)
    if (fileRef.current) fileRef.current.value = ''
  }
  async function upload() {
    if (!pending || starting.current) return
    starting.current = true; setBusy(true)
    const fd = new FormData(); fd.append('file', pending.file)
    try { const r = await api('/api/runs/upload', { method: 'POST', body: fd }); URL.revokeObjectURL(pending.url); navigate(`/run/${r.run_id}`) }
    catch (e) { notify(e.message) } finally { starting.current = false; setBusy(false) }
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Process an invoice</h1><p>Upload a vendor invoice PDF. It goes through nine checks and comes back as Approve, Needs review or Reject, with the reason for every step.</p></div>
        <Link className="btn" to="/demo">Try the demo invoices</Link>
      </div>
      <div className="two-col">
        <div>
          <div className={'dropzone' + (over ? ' over' : '')} onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
            onDrop={e => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]) }}>
            <div className="icon"><IconUpload width={28} height={28} /></div>
            <h2>Drop an invoice PDF here</h2>
            <div className="muted">or click to choose a file · you can preview it before it is processed</div>
            <input ref={fileRef} type="file" accept="application/pdf" hidden onChange={e => choose(e.target.files[0])} />
          </div>
          <div className="flow">
            {FLOW.map((s, i) => (
              <div className="card step" key={s.title}><div className="n">{i + 1}</div><h3>{s.title}</h3><p>{s.text}</p><div className="tools">{s.tools}</div></div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Recent runs</h2><Link className="right small" to="/dashboard">See all</Link></div>
          {recent === null
            ? <div className="empty">Loading…</div>
            : recent.length === 0
            ? <div className="empty">No invoices processed yet.<br />Upload one, or run the <Link to="/demo">demo invoices</Link>.</div>
            : recent.map(r => (
              <Link key={r.id} className="list-row" to={`/run/${r.id}`}>
                <span className="mono muted">#{r.id}</span>
                <span className="grow"><b>{r.vendor_name || r.filename}</b><span className="sub">{r.invoice_number || '—'} · {fmtINR(r.total)} · {fmtTime(r.created_at)}</span></span>
                <span className={`pill ${r.status === 'done' ? r.decision : 'running'}`}>{r.status === 'done' ? LABEL[r.decision] : 'Processing'}</span>
              </Link>
            ))}
        </div>
      </div>
      {pending && (
        <PdfModal title={pending.file.name} subtitle={`${(pending.file.size / 1024).toFixed(0)} KB · check it is the right invoice, then process it`}
          src={pending.url} onClose={closePreview} actionLabel={busy ? 'Starting…' : 'Process this invoice'} onAction={upload} busy={busy} />
      )}
    </>
  )
}

export default function Process() {
  const { runId } = useParams()
  const { refreshCount, notify } = useOutletContext()
  const run = useRun(runId, refreshCount)
  if (runId && run) return <RunView run={run} notify={notify} />
  return <Upload />
}
