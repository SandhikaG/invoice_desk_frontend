// Small inline icons (stroke style), so the app needs no icon library.
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const IconUpload = (p) => <svg {...base} {...p}><path d="M12 16V4" /><path d="M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" /></svg>
export const IconPlay = (p) => <svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M10 8.5l5 3.5-5 3.5z" /></svg>
export const IconChart = (p) => <svg {...base} {...p}><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></svg>
export const IconInbox = (p) => <svg {...base} {...p}><path d="M3 13l3-8h12l3 8" /><path d="M3 13v6a1 1 0 001 1h16a1 1 0 001-1v-6h-5l-2 3h-4l-2-3z" /></svg>
export const IconDb = (p) => <svg {...base} {...p}><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>
export const IconBack = (p) => <svg {...base} {...p}><path d="M15 18l-6-6 6-6" /></svg>
export const IconDoc = (p) => <svg {...base} {...p}><path d="M6 3h8l4 4v14H6z" /><path d="M9.5 13.5l2 2 3.5-4" /></svg>
