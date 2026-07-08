"""POST /transactions/{id}/refund — flip a succeeded charge to refunded.

Refund only flips status, which keeps the dashboard and the duplicate analysis easy
to read. Every refund is recorded server-side in the API log for Finance (which
transaction, how much, when) — never any card data.
"""
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from api.charges import log_request
from api.db import connect

router = APIRouter()


@router.post("/transactions/{txn_id}/refund")
def refund(txn_id: str):
    conn = connect()
    row = conn.execute("SELECT * FROM transactions WHERE id = ?", (txn_id,)).fetchone()

    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="transaction not found")

    if row["status"] != "succeeded":
        conn.close()
        raise HTTPException(status_code=409, detail=f"cannot refund a {row['status']} transaction")

    conn.execute("UPDATE transactions SET status = 'refunded' WHERE id = ?", (txn_id,))
    conn.commit()
    updated = conn.execute("SELECT * FROM transactions WHERE id = ?", (txn_id,)).fetchone()
    conn.close()

    # Compliance: one audit record per refund. Amount and timestamp only — no PAN.
    log_request({
        "ts": datetime.now(timezone.utc).isoformat(),
        "route": "/transactions/{txn_id}/refund",
        "txn_id": txn_id,
        "amount_cents": row["amount_cents"],
        "status": 200,
    })

    return dict(updated)
