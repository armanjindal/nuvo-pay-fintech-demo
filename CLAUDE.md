# CLAUDE.md — NuvoPay Engineering Standards

NuvoPay is a digital payments service. These standards apply to every change. Claude Code
reads this file at the start of every session.

## Architecture
- `api/` — Python 3.12, FastAPI, SQLite (stdlib `sqlite3`, no ORM). One router per
  resource (`charges`, `refunds`, `transactions`, `customers`, `metrics`); `db.py` owns
  the connection. Tests live in `api/tests/`.
- `web/` — ops console. React + TypeScript (Vite), plain CSS. `src/api.ts` is the only
  module that calls the backend; views compose components, no state library.
- `loadgen/` — synthetic traffic generator; seeds the local database and CSV exports.
- `analysis/` — data-science workspace with its own rules: see `analysis/CLAUDE.md`.
- `.github/workflows/ci.yml` — the required checks: `tests`, `security`, `build`.

## Money
- All monetary values are integer **cents**. Never use floats for money.
- Never log full card numbers (PANs). Last four digits only.

## Change control
- Any change to `api/charges.py` or `api/refunds.py` (money movement) must be planned in
  **plan mode** — propose the approach and get human approval before editing.
- Tests must pass and the security scan must be clean before a change is merged.

## Branches & pull requests
- **Never commit to `main`.** Every change happens on a feature branch named after its
  Jira ticket: `<KEY>-<short-slug>` (e.g. `KAN-4-refund-drawer`).
- Push, then open a pull request into `main` with `gh pr create`. Every PR references
  the Jira ticket that drove it.
- **After opening the pull request, move its Jira ticket to "In Review"** and post the
  PR link on the ticket, so the board reflects reality without anyone touching it.
- Merging requires green CI and human approval — branch protection enforces this.
  Never merge a pull request yourself.

## Review
- A human reviews and approves every pull request before merge.
  **Engineers own what lands in the repository.**
