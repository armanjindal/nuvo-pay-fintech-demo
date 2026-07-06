"""Read-only endpoints that power the ops dashboard: list, detail, health."""
from fastapi import APIRouter, HTTPException, Response

from api.db import connect

router = APIRouter()


@router.get("/transactions")
def list_transactions(
    response: Response,
    status: str | None = None,
    card_brand: str | None = None,
    search: str | None = None,
    flagged: bool = False,
    limit: int = 100,
    offset: int = 0,
):
    # Build the WHERE clause from whichever filters were provided.
    where, params = [], []
    if status:
        where.append("status = ?")
        params.append(status)
    if card_brand:
        where.append("card_brand = ?")
        params.append(card_brand)
    if flagged:
        where.append("fraud_flagged = 1")
    if search:
        where.append("(customer_id LIKE ? OR merchant LIKE ?)")
        params += [f"%{search}%", f"%{search}%"]

    clause = ("WHERE " + " AND ".join(where)) if where else ""
    conn = connect()
    # Total rows matching the filters (before limit/offset) so the UI can paginate.
    total = conn.execute(
        f"SELECT COUNT(*) FROM transactions {clause}", params
    ).fetchone()[0]
    rows = conn.execute(
        f"SELECT * FROM transactions {clause} ORDER BY created_at DESC LIMIT ? OFFSET ?",
        (*params, limit, offset),
    ).fetchall()
    conn.close()
    response.headers["X-Total-Count"] = str(total)
    return [dict(r) for r in rows]


@router.get("/transactions/{txn_id}")
def get_transaction(txn_id: str):
    conn = connect()
    row = conn.execute("SELECT * FROM transactions WHERE id = ?", (txn_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="transaction not found")
    return dict(row)


@router.get("/health")
def health():
    return {"status": "ok"}
