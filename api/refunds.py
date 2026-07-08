"""POST /transactions/{id}/refund — flip a succeeded charge to refunded.

Refund only flips status, which keeps the dashboard and the duplicate analysis
easy to read. Every refund is recorded in the API log for compliance.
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

    # Compliance: money moved, so record which transaction, how much, and when.
    # Never log full card numbers — amount and customer only.
    log_request({
        "ts": datetime.now(timezone.utc).isoformat(),
        "route": "/transactions/{id}/refund",
        "txn_id": txn_id,
        "customer_id": updated["customer_id"],
        "amount_cents": updated["amount_cents"],
        "status": 200,
    })

    return dict(updated)
