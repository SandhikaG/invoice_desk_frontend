import { useEffect, useState } from 'react'
import { API, api } from './api.js'

// Subscribes to a run's live event stream and folds the events into one state object.
export default function useRun(runId, onDone) {
  const [run, setRun] = useState(null)
  useEffect(() => {
    if (!runId) { setRun(null); return }
    let alive = true
    setRun({ id: Number(runId), stages: {}, fields: null, decision: null })
    api(`/api/runs/${runId}`).then(r => alive && setRun(s => s && { ...s, filename: r.filename, created_at: r.created_at })).catch(() => {})
    const es = new EventSource(`${API}/api/runs/${runId}/events`)
    es.onmessage = (m) => {
      const ev = JSON.parse(m.data)
      if (!alive) return
      setRun(s => {
        if (!s) return s
        if (ev.type === 'stage_start') return { ...s, current: ev.stage, stages: { ...s.stages, [ev.stage]: { running: true } } }
        if (ev.type === 'stage_end') return { ...s, stages: { ...s.stages, [ev.stage]: ev } }
        if (ev.type === 'fields') return { ...s, fields: ev.fields, method: ev.method }
        if (ev.type === 'decision') return { ...s, decision: ev }
        return s
      })
      if (ev.type === 'decision') {
        es.close()
        // pick up the saved summary (vendor, invoice no., PO) for the header
        api(`/api/runs/${runId}`).then(r => alive && setRun(s => s && { ...s, saved: r })).catch(() => {})
        onDone?.()
      }
    }
    es.onerror = () => es.close()
    return () => { alive = false; es.close() }
  }, [runId]) // eslint-disable-line react-hooks/exhaustive-deps
  return run
}
