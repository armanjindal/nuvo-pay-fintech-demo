"""POST /transactions/{id}/refund — flip a succeeded charge to refunded.

Flipping status keeps the dashboard and the duplicate analysis easy to read. Because a
refund moves money, every refund is also recorded server-side in the API log (transaction,
amount, timestamp) so Finance can reconcile disputes.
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

    # Compliance: money moved, so record it. No card fields logged (last-four only lives
    # elsewhere; nothing PAN-like is written here).
    log_request({
        "ts": datetime.now(timezone.utc).isoformat(),
        "route": f"/transactions/{txn_id}/refund",
        "transaction_id": txn_id,
        "amount_cents": row["amount_cents"],
        "status": 200,
    })

    return dict(updated)
