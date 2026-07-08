# CLAUDE.md — analysis/ workspace rules

This is NuvoPay's data-science workspace, separate from production code. Exploratory
work is lower-stakes than a product change: **no plan mode, no PR — iterate freely.**
The conventions below keep it clean and repeatable.

## Conventions
- **One folder per analysis**, dated: `analysis/YYYY-MM-DD-<slug>/`
  (e.g. `analysis/2026-07-07-duplicate-charge-incident/`). Scripts, intermediate
  files, and outputs all stay inside that folder. Never mix two analyses.
- **Inputs are CSV exports** (e.g. `analysis/transactions.csv` from the ops export).
  Analysis code never reads or writes the live `nuvopay.db`.
- **The deliverable is `dashboard.html`** — one self-contained file (inline styles and
  charts, no external CDNs), headline numbers on top, supporting charts below. Anyone
  can open it in a browser with nothing to install.
- **Nothing here is committed** — the directory is gitignored apart from this file.
  A finding that graduates into a product change goes through the normal
  ticket → branch → PR flow (see the repo root `CLAUDE.md`).
- **Money rules still apply:** compute in integer cents; format as dollars only when
  rendering. No PANs anywhere.

## Current data
`transactions.csv` — transaction-log export covering the recent duplicate-charge
incident. Columns: `ts, customer_id, merchant, amount_cents, card_brand,
idempotency_key, http_status, is_retry, fraud_flagged`.
