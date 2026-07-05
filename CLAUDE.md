# CLAUDE.md — NovaPay Engineering Standards

NovaPay is a digital payments service. These standards apply to every change. Claude Code
reads this file at the start of every session.

## Stack
- Backend: Python 3.12, FastAPI, SQLite (stdlib `sqlite3`). No ORM.
- Frontend: React + TypeScript (Vite), plain CSS.

## Money
- All monetary values are integer **cents**. Never use floats for money.
- Never log full card numbers (PANs). Last four digits only.

## Change control
- Any change to `api/charges.py` or `api/refunds.py` (money movement) must be planned in
  **plan mode** — propose the approach and get human approval before editing.
- Tests must pass and the lint/security check must be clean before a change is merged.
- Every pull request references the Linear ticket that drove it.

## Review
- A human reviews and approves every pull request before merge.
  **Engineers own what lands in the repository.**
