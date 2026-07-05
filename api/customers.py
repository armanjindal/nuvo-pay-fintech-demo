"""GET /customers — a per-customer rollup for the Customers view."""
from fastapi import APIRouter

from api.db import connect

router = APIRouter()


@router.get("/customers")
def list_customers(limit: int = 100):
    conn = connect()
    rows = conn.execute(
        """
        SELECT customer_id,
               COUNT(*)          AS txn_count,
               SUM(amount_cents) AS total_cents
        FROM transactions
        GROUP BY customer_id
        ORDER BY total_cents DESC
        LIMIT ?
        """,
        (limit,),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]
