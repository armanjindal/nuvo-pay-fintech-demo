"""POST /transactions/{id}/refund — flip a succeeded charge to refunded.

Pre-built and tested. Refund only flips status, which keeps the dashboard and the
duplicate analysis easy to read.
"""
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

    conn.execute("UPDATE transactions SET status = 'refunded' WHERE id = ?", (txn_id,))
    # Record the refund in the audit log in the same transaction as the status flip, so
    # the flip and its durable record commit together (or not at all). Amounts stay in
    # integer cents; no card data is written here.
    refunded_at = datetime.now(timezone.utc).isoformat()
    conn.execute(
        "INSERT INTO refunds_audit (transaction_id, customer_id, amount_cents, refunded_at) "
        "VALUES (?, ?, ?, ?)",
        (txn_id, row["customer_id"], row["amount_cents"], refunded_at),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM transactions WHERE id = ?", (txn_id,)).fetchone()
    conn.close()
    return dict(updated)
