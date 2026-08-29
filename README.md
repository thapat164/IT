# CMG IT Portfolio Dashboard

Live dashboard for the CMG central IT project portfolio: demand pipeline, approved projects,
governance process, timeline and reports. Static — no server, no build step.

## Publish with GitHub Pages

1. Push these files to the repository root:
   - `index.html` (copy of `IT Project Dashboard v2.html`)
   - `app-modern.css`, `dash-*.js`, `data.json`
   - `_ds/modernist-397a360d-0abf-4ff0-bcaa-117f8204824d/` (styles.css + _ds_bundle.js)
2. Repository **Settings → Pages → Source: Deploy from a branch → main / root**.
3. Open `https://<user>.github.io/IT-Dashboard/` — anyone with the link sees the same data.

A public repository means a public link. Keep the repository private (GitHub Enterprise) or host
internally if the portfolio is confidential.

## Updating the data

`data.json` is the published snapshot every viewer loads.

- In the dashboard: **Settings → Publishing a shared copy → Export data.json**
- Commit the new `data.json` — viewers pick it up on their next load.
- Import a fresh workbook first if the source changed: **Settings → Excel data source → Import workbook**.

Browser edits stay in that browser. Publishing `data.json` is how a change reaches everyone.

## Roles

- **PMO admin** — full edit, Reports, Settings, Excel import/export, approval gate.
- **BU user** — read-only, scoped to one function, no budget columns.

Both are a front-end demonstration of the intended permissions, not enforced security.
Real access control needs the authenticated deployment described in Settings.

## Source

- Project data: `2026 Project_202600608.xlsx` (snapshot 08 Jun 2026)
- Governance: `CMG IT CR & Business Case Process_2026.pptx`

## Data source (28 Aug 2026)

The portfolio in `dash-data-cmg.js` is generated from the live master workbook, read through the Microsoft 365 connector:

- File: **CMG IT Project Master 2026.xlsx** — sheet `PROJECT`, 71 rows x 26 columns
- Location: `sites/CMGITProject/Shared Documents/IT Project 2026/`
- Reconciliation at read time: 26 committed + 27 still in demand + 13 cancelled + 5 postponed = 71; 9 delivered + 15 in progress + 2 not started = 26; Plan 48 + Unplanned 23 = 71
- Progress % is not a column in the workbook — In-Progress items keep any previously recorded %, otherwise the status default applies (Not-Started 0, In-Progress 50, Go-Live 100)
- Project health (On Track / At Risk / Overdue) is derived in `dash-portfolio.js` from target date vs. as-of date, not stored in the workbook
