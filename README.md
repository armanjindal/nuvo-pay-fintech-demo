# NuvoPay

Internal payments platform — charge processing, refunds, and the ops console the payments
team uses to monitor transactions.

## Run locally
- **API:** `python -m uvicorn api.main:app --port 8000`
- **Console:** `cd web && npm install && npm run dev` → http://localhost:5173
- **Tests:** `python -m pytest api/tests`

Money is always integer cents. Engineering standards live in [CLAUDE.md](./CLAUDE.md).
