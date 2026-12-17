import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { API, LABEL, api, post } from '../api.js'
import PdfModal from '../components/PdfModal.jsx'

const GROUPS = [
  { key: 'clean', title: 'Clean invoices', text: 'These pass every check, including a partial bill and a small overrun inside the tolerance.' },
  { key: 'edge', title: 'Edge cases', text: 'Real-world problems a simple invoice-vs-PO check would miss.' },
  { key: 'other', title: 'Other checks', text: 'Vendor identity and GST rules.' },
]

export default function Demo() {
  const { notify, version, reset } = useOutletContext()
  const [samples, setSamples] = useState(null) // null = still loading
  const [results, setResults] = useState({})
  const [preview, setPreview] = useState(null)
  const navigate = useNavigate()
  const starting = useRef(false)

  useEffect(() => { api('/api/samples').then(setSamples).catch(e => notify(e.message)) }, [notify])
  useEffect(() => {
    // latest finished result per demo file, to show "matches expected"
    api('/api/runs').then(runs => {
      const out = {}
      for (const r of runs) if (r.status === 'done' && !out[r.filename]) out[r.filename] = r
      setResults(out)
    }).catch(() => {})
  }, [version])

  async function run(file) {
    if (starting.current) return
    starting.current = true
    try { const r = await post('/api/runs/sample', { name: file }); navigate(`/run/${r.run_id}`) }
    catch (e) { notify(e.message) } finally { setTimeout(() => { starting.current = false }, 800) }
  }

  const ran = Object.keys(results).length
  return (
    <>
      <div className="page-head">
        <div><h1>Demo invoices</h1></div>
      </div>
      <div className="notice">
        <div className="grow"><b>Run them in order, 1 to 10.</b> Invoice 4 builds on invoice 3 (same PO), and invoice 5 is a re-sent copy of invoice 1. {ran > 0 && 'Reset first for a clean run.'}</div>
        <button className="btn dark" onClick={reset}>Reset demo</button>
      </div>
      {samples === null && <div className="card empty">Loading demo invoices…</div>}
      {GROUPS.map(g => {
        const items = (samples || []).map((s, i) => ({ ...s, n: i + 1 })).filter(s => s.group === g.key)
        if (!items.length) return null
        return (
          <section className="group" key={g.key}>
            <div className="group-head"><h2>{g.title}</h2></div>
            <div className={`demo-grid ${items.length === 3 ? 'cols-3' : 'cols-2'}`}>
              {items.map(s => {
                const res = results[s.file]
                return (
                  <div className="card demo" key={s.file}>
                    <div className="top"><span className="num">{s.n}</span>{s.kind && <span className="kind">{s.kind}</span>}</div>
                    <h3>{s.title}</h3>
                    <p>{s.tests}</p>
                    <div className="foot">
                      <div className="expect">
                        <span className="muted small">Expect</span><span className={`pill ${s.expected}`}>{LABEL[s.expected]}</span>
                        {res && <Link to={`/run/${res.id}`} className={`match ${res.decision === s.expected ? 'ok' : 'no'}`}>
                          {res.decision === s.expected ? '✓ matched' : `Got ${LABEL[res.decision]}`}</Link>}
                      </div>
                      <div className="btns">
                        <button className="btn sm" onClick={() => setPreview(s)}>Preview</button>
                        <button className="btn primary sm" onClick={() => run(s.file)}>{res ? 'Run again' : 'Run'}</button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}
      {preview && (
        <PdfModal title={`${preview.n}. ${preview.title}`} subtitle={`${preview.file} · expect ${LABEL[preview.expected]}`}
          src={`${API}/api/samples/${preview.file}/file`} onClose={() => setPreview(null)}
          actionLabel="Run this invoice" onAction={() => run(preview.file)} />
      )}
    </>
  )
}
