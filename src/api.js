// All calls to the FastAPI backend go through here.
// Locally, Vite forwards /api to the backend; when deployed, VITE_API_BASE is the backend URL.
export const API = import.meta.env.VITE_API_BASE || ''

export async function api(path, options) {
  const r = await fetch(API + path, options)
  if (!r.ok) {
    let msg = r.statusText
    try { const j = await r.json(); msg = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail) } catch { /* not JSON */ }
    throw new Error(msg)
  }
  return r.json()
}

export const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
export const put = (path, body) => api(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export const fmtINR = (n) => n == null ? '—' :
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n)

// The server stores times in UTC. Older records have no offset, so read those as UTC too; the browser then
// shows them in the viewer's own time zone (IST in India).
export const fmtTime = (iso) => {
  if (!iso) return ''
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + 'Z')
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export const LABEL = { approve: 'Approve', review: 'Needs review', reject: 'Reject', running: 'Processing' }
export const VERDICT = { approve: 'Approved', review: 'Needs review', reject: 'Rejected', running: 'Processing…' }

// The 9 stages, grouped into the three steps used to explain the process.
export const STAGES = {
  1: ['Intake', 'Store and fingerprint the file'],
  2: ['Read', 'Text layer, or OCR for scans'],
  3: ['Extract fields', 'Turn text into structured fields'],
  4: ['Validate', 'Maths, dates, number format'],
  5: ['Vendor match', 'GSTIN, name, bank details'],
  6: ['PO match', 'Against the balance left on the PO'],
  7: ['Duplicate check', 'File, number, amount and date'],
  8: ['Tax check', 'CGST + SGST or IGST, GST rate'],
  9: ['Decide and act', 'Rules pick one outcome'],
}
export const PHASES = [
  { n: 1, title: 'Read the invoice', hint: 'What does it say?', stages: [1, 2, 3] },
  { n: 2, title: 'Check it', hint: 'Can we trust it?', stages: [4, 5, 6, 7, 8] },
  { n: 3, title: 'Decide', hint: 'Pay, hold or stop?', stages: [9] },
]

export const sevLabel = (s) => (s === 'note' ? 'Note' : s === 'review' ? 'Review' : 'Reject')
