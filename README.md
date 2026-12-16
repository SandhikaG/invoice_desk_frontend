# Invoice Desk: frontend

React app for Invoice Desk. Upload an invoice PDF, watch the nine stages run live, and see the decision with its reasons. It holds no business logic: everything comes from the backend API, a separate repository ([invoice_desk_backend](https://github.com/SandhikaG/invoice_desk_backend)).

## Stack

React 18, Vite 5, React Router 6. Plain CSS (`src/index.css`), no UI library; icons are inline SVG.

## Pages

| Page | Route | What it does |
|---|---|---|
| Process invoice | `/` | Drop or choose a PDF, preview it, process it; recent runs |
| Run | `/run/:id` | Live run view: decision banner, the 9 stages grouped Read / Check / Decide, the PDF, extracted fields, next action and vendor message |
| Demo invoices | `/demo` | The 10 demo invoices in three groups, each with preview, run and expected vs actual result |
| Dashboard | `/dashboard` | Totals, run history with filters, CSV export, purchase order balances |
| Review queue | `/review` | Invoices needing a person; approve or reject with a reason |
| Vendors and POs | `/reference` | Vendor master and PO register, with add and edit |

## Folder structure

```
invoice_desk_frontend/
  src/
    main.jsx          routes
    App.jsx           layout: sidebar, database status, reset
    api.js            API calls, formatting, stage names
    useRun.js         subscribes to a run's live event stream
    icons.jsx         inline icons
    index.css         all styles
    components/       RunView, SidePanel, PdfModal
    pages/            Process, Demo, Dashboard, Review, Reference
  public/favicon.svg
  index.html  vite.config.js  package.json  .env.example
  render.yaml   Render blueprint (static site)
  vercel.json   Vercel page-route rewrite
```

## Run locally

**Prerequisites:** Node.js 20+, and the backend running on port 8000 (see the backend repository's README).

```bash
git clone https://github.com/SandhikaG/invoice_desk_frontend.git
cd invoice_desk_frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite forwards every `/api` call to `http://localhost:8000`, so no settings are needed.

## Environment variable

| Variable | When | Example |
|---|---|---|
| `VITE_API_BASE` | Only when the frontend is hosted separately from the backend | `https://invoice-desk-api.onrender.com` |

It is read at build time, so set it in the hosting dashboard before building. Locally, leave it empty.

## Build

```bash
npm run build      # outputs dist/
npm run preview    # serves dist/ on http://localhost:4173, /api forwarded to port 8000
```

## Deploy

Deploy the backend first, because the frontend needs its URL.

**Option A: Render (static site).** `render.yaml` defines `invoice-desk-web`:
1. Render > New > Blueprint > pick this repository.
2. Set `VITE_API_BASE` to the backend URL, then redeploy.
3. Page routes like `/dashboard` and `/run/4` are rewritten to `index.html` by the blueprint.

Without the blueprint: New > Static Site > this repo, build command `npm ci && npm run build`, publish directory `dist`, and add a rewrite rule `/*` to `/index.html`.

**Option B: Vercel.**
1. Import this repository. Framework preset: Vite. Build command `npm run build`, output `dist`.
2. Add the environment variable `VITE_API_BASE` = backend URL.
3. `vercel.json` sends page routes to `index.html`, so refreshing `/run/4` works.

Then, on the backend, set `CORS_ORIGINS` to the frontend URL and redeploy the backend.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Sidebar says "Backend not reachable" | Backend not running (local), or `VITE_API_BASE` is wrong (deployed). Rebuild after changing it |
| Browser console shows a CORS error | Set the backend's `CORS_ORIGINS` to the exact frontend URL, without a trailing slash |
| Refreshing a page like `/run/4` gives 404 | The host is missing the rewrite to `index.html` (Render: `render.yaml` routes; Vercel: `vercel.json`) |
| Stages don't update live | A proxy is buffering the event stream; the backend already sends `X-Accel-Buffering: no` |
| Changes don't show | Hard refresh with Ctrl+F5 |
