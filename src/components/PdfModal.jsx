import { useEffect } from 'react'

// Shows a PDF in a large overlay, with an optional action (e.g. "Run this invoice").
export default function PdfModal({ title, subtitle, src, onClose, actionLabel, onAction, busy }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="pdf-modal">
        <div className="pdf-modal-head">
          <div style={{ minWidth: 0 }}><h3>{title}</h3>{subtitle && <div className="muted small">{subtitle}</div>}</div>
          <div className="right">
            <button className="btn" onClick={onClose}>Close</button>
            {onAction && <button className="btn primary" disabled={busy} onClick={onAction}>{actionLabel}</button>}
          </div>
        </div>
        <iframe title={title} src={`${src}#view=FitH`} />
      </div>
    </div>
  )
}
