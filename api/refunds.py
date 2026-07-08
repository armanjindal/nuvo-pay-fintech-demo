"""POST /transactions/{id}/refund — flip a succeeded charge to refunded.

Refund only flips status, which keeps the dashboard and the duplicate analysis easy to
read. Every refund is also written to the API log for compliance (which transaction, how
much, and when) — Finance pulls this if a customer disputes. Card data is last-four only.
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

    # Compliance audit trail: record the money movement. Never log full PANs — last four only.
    log_request({
        "ts": datetime.now(timezone.utc).isoformat(),
        "route": "/transactions/{id}/refund",
        "transaction_id": txn_id,
        "customer_id": row["customer_id"],
        "amount_cents": row["amount_cents"],
        "card_last4": row["card_last4"],
        "status": 200,
    })

    return dict(updated)
