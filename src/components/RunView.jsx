import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PHASES, STAGES, VERDICT, fmtINR, sevLabel } from '../api.js'
import { IconBack } from '../icons.jsx'
import SidePanel from './SidePanel.jsx'

const ICON = { pass: '✓', warn: '!', fail: '✕', skip: '–' }

function Stage({ num, st }) {
  const [name, what] = STAGES[num]
  const status = st?.status || (st?.running ? 'running' : 'pending')
  const hasIssue = status === 'warn' || status === 'fail'
  const [open, setOpen] = useState(null)
  const isOpen = open ?? hasIssue
  const details = st?.details || []
  const findings = st?.findings || []
  const hasMore = details.length > 0 || findings.length > 0
  return (
    <div className={`stage ${status}`}>
      <div className="ico">{status === 'pending' ? num : status === 'running' ? '' : ICON[status]}</div>
      <div>
        <div><span className="name">{num}. {name}</span><span className="what">{what}</span></div>
        {st?.summary && <div className="sum">{st.summary}</div>}
        {(st?.tool || hasMore) && (
          <div className="meta">
            {st?.tool && <span className="tool">{st.tool}</span>}
            {hasMore && <button className="link" onClick={() => setOpen(!isOpen)}>{isOpen ? 'Hide details' : 'Show details'}</button>}
          </div>
        )}
      </div>
      <div className="ms">{st?.ms != null ? `${st.ms} ms` : ''}</div>
      {isOpen && hasMore && (
        <div className="more">
          {findings.map((f, i) => (
            <div key={i} className={`finding ${f.severity}`}><span className="tag">{sevLabel(f.severity)}</span><span>{f.message}</span></div>
          ))}
          {details.length > 0 && <dl className="kv">{details.map((d, i) => [<dt key={'t' + i}>{d.label}</dt>, <dd key={'d' + i}>{d.value}</dd>])}</dl>}
        </div>
      )}
    </div>
  )
}

function Banner({ run }) {
  const d = run.decision
  const state = d ? d.decision : 'running'
  const done = Object.values(run.stages).filter(s => s.status).length
  const s = run.saved || {}
  const f = run.fields || {}
  const duration = d?.duration_ms != null ? (d.duration_ms < 1000 ? `${d.duration_ms} ms` : `${(d.duration_ms / 1000).toFixed(1)} s`) : '…'
  return (
    <div className={`banner ${state}`}>
      <div className="banner-top">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="label">Decision</div>
          <div className="verdict">{VERDICT[state]}</div>
          {d ? <div className="headline">{d.headline}</div>
            : <><div className="headline">Stage {Math.min(done + 1, 9)} of 9: {STAGES[Math.min(done + 1, 9)][0]}</div>
              <div className="progress"><i style={{ width: `${done / 9 * 100}%` }} /></div></>}
          {d?.override && <div className="headline small"><b>Reviewer:</b> changed to {VERDICT[d.override.action]}. "{d.override.reason}"</div>}
        </div>
      </div>
      <div className="facts">
        <div><span className="label">Vendor</span><b>{s.vendor_name || f.vendor_name || '—'}</b></div>
        <div><span className="label">Invoice no.</span><b className="mono">{s.invoice_number || f.invoice_number || '—'}</b></div>
        <div><span className="label">Amount</span><b>{fmtINR(s.total ?? f.total)}</b></div>
        <div><span className="label">PO</span><b className="mono">{s.po_number ? `${s.po_number}${s.po_inferred ? ' (suggested)' : ''}` : (f.po_number || '—')}</b></div>
        <div><span className="label">Processed in</span><b>{duration}</b></div>
      </div>
    </div>
  )
}

function NextSteps({ d, notify }) {
  if (!d) return null
  const reasons = (d.reasons || []).filter(r => r.severity !== 'note' || d.decision === 'approve')
  const steps = (d.next_action || '').split(/ (?=\d\. )/)
  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div className="card-head"><h2>What happens next</h2></div>
      <div className="next">
        {reasons.length > 0 && (
          <div>
            <div className="label" style={{ marginBottom: 8 }}>{d.decision === 'approve' ? 'Notes' : 'Why'}</div>
            <ul className="reasons">{reasons.map((r, i) => (
              <li key={i}><span className={`pill ${r.severity === 'reject' ? 'reject' : r.severity === 'review' ? 'review' : 'neutral'}`}>{sevLabel(r.severity)}</span><span>{r.message}</span></li>
            ))}</ul>
          </div>
        )}
        <div className="box action"><div className="label" style={{ marginBottom: 4 }}>Next action for accounts payable</div>{steps.map((x, i) => <div key={i}>{x}</div>)}</div>
        {d.vendor_note && (
          <div className="box">
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <div className="label">Message to the vendor</div>
              <button className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => { navigator.clipboard.writeText(d.vendor_note); notify('Vendor message copied') }}>Copy</button>
            </div>
            <pre className="note-box">{d.vendor_note}</pre>
          </div>
        )}
      </div>
    </div>
  )
}

export default function RunView({ run, notify }) {
  return (
    <>
      <Link className="back" to="/"><IconBack width={16} height={16} />Process another invoice</Link>
      <div className="page-head" style={{ marginBottom: 16 }}>
        <div><h1>Run #{run.id}</h1><p className="mono" style={{ fontSize: '.9rem' }}>{run.filename || ''}</p></div>
      </div>
      <Banner run={run} />
      <div className="run-grid">
        <div>
          <div className="card">
            <div className="card-head"><h2>How the decision was made</h2><span className="right muted small">9 stages · click a stage for details</span></div>
            {PHASES.map(p => (
              <div className="phase" key={p.n}>
                <div className="phase-title"><span className="n">{p.n}</span><h3>{p.title}</h3><span>{p.hint}</span></div>
                {p.stages.map(n => <Stage key={`${run.id}-${n}`} num={n} st={run.stages[n]} />)}
              </div>
            ))}
          </div>
          <NextSteps d={run.decision} notify={notify} />
        </div>
        <div className="sticky"><SidePanel run={run} /></div>
      </div>
    </>
  )
}
