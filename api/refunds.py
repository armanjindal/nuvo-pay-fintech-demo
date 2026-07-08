"""POST /transactions/{id}/refund — flip a succeeded charge to refunded.

Pre-built and tested. Refund only flips status, which keeps the dashboard and the
duplicate analysis easy to read.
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

    # Compliance: every refund moves money, so record it server-side. Amount and ids
    # only — never card numbers. Finance pulls this if a customer disputes.
    log_request({
        "ts": datetime.now(timezone.utc).isoformat(),
        "route": "/transactions/{id}/refund",
        "transaction_id": txn_id,
        "amount_cents": updated["amount_cents"],
        "status": 200,
    })

    return dict(updated)
