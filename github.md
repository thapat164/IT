repo: thapat164/IT-Dashboard
branch: main
path:

## Last sync
date: 2026-08-29T00:00:00Z
state: not yet pushed — repo main has no commits. index.html added so GitHub Pages serves the dashboard at the site root.
note: repository still has no commits on main (tree endpoint returns 409 / empty). Nothing to import. The dashboard is built entirely from the user's own files and is ready to push — see README.md for the file list and the GitHub Pages steps. Publishing to Pages also gives the Entra SSO app registration a stable redirect URI, which is currently the blocker on sign-in.

### Updated in this project
- Dashboard page rebuilt around 2026 delivery execution: six reconciling KPIs, delivery-status and health donuts, demand by function, financial summary.
- Portfolio model split into five separate dimensions in dash-portfolio.js (origin, state, delivery status, health, priority) with a reconciliation check.
- Data loaded from the live master workbook via the Microsoft 365 connector (CMG IT Project Master 2026.xlsx, 71 rows, read 28 Aug 2026).
- Microsoft 365 SSO (MSAL, auth code + PKCE) gating the page to @cmg.co.th, plus a Sync now button for a Power Automate endpoint.

## Screen map
| Screen | Repo files |
| --- | --- |
| IT Project Dashboard v2.html — all views (Modernist, primary) | — (no upstream source yet) |
| IT Project Dashboard.html — all views (Industry) | — (no upstream source yet) |
| CMG IT Portfolio - shareable.html — standalone bundle | — |
| BigQuery warehouse - build guide.html | — |
| SharePoint + Power Automate - build guide.html | — |
| data.json — published snapshot | — |
| index.html — Pages entry, redirects to the dashboard | — |
