"""Refund a succeeded charge, and list the refunds already issued.

POST /transactions/{id}/refund flips a succeeded charge to refunded AND records an
audit row in the `refunds` table — both in one commit, so every refund is traceable.
GET /refunds returns that history, newest first.
"""
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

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

    refund_id = "rfd_" + uuid.uuid4().hex[:16]
    created_at = datetime.now(timezone.utc).isoformat()

    # Flip the charge and write the audit record together, so the two never diverge.
    conn.execute("UPDATE transactions SET status = 'refunded' WHERE id = ?", (txn_id,))
    conn.execute(
        "INSERT INTO refunds "
        "(id, transaction_id, customer_id, merchant, amount_cents, currency, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (refund_id, txn_id, row["customer_id"], row["merchant"],
         row["amount_cents"], row["currency"], created_at),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM transactions WHERE id = ?", (txn_id,)).fetchone()
    conn.close()
    return dict(updated)


@router.get("/refunds")
def list_refunds():
    conn = connect()
    rows = conn.execute("SELECT * FROM refunds ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]
