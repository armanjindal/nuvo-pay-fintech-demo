"""GET /metrics — the headline numbers shown on the ops dashboard."""
from fastapi import APIRouter

from api.db import connect

router = APIRouter()


@router.get("/metrics")
def metrics():
    conn = connect()

    def scalar(sql):
        return conn.execute(sql).fetchone()[0]

    total = scalar("SELECT COUNT(*) FROM transactions")
    gross = scalar("SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE status = 'succeeded'")
    succeeded = scalar("SELECT COUNT(*) FROM transactions WHERE status = 'succeeded'")
    refunded = scalar("SELECT COUNT(*) FROM transactions WHERE status = 'refunded'")
    flagged = scalar("SELECT COUNT(*) FROM transactions WHERE fraud_flagged = 1")

    # A duplicate charge is a (customer, merchant, amount, card) combination that appears
    # more than once. We count the extra rows beyond the first in each such group.
    # Refunded charges are resolved, so they no longer count toward live duplicates —
    # refunding a duplicate drops this number, which is what the incident dashboard tracks.
    duplicates = scalar(
        """
        SELECT COALESCE(SUM(n - 1), 0) FROM (
            SELECT COUNT(*) AS n FROM transactions
            WHERE status = 'succeeded'
            GROUP BY customer_id, merchant, amount_cents, card_last4
            HAVING COUNT(*) > 1
        )
        """
    )

    conn.close()
    return {
        "total": total,
        "gross_volume_cents": gross,
        "succeeded": succeeded,
        "refunded": refunded,
        "flagged": flagged,
        "duplicates": duplicates,
    }
