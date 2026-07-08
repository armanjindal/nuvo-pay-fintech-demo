"""POST /charge — record a payment against a customer's card."""
import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Header
from pydantic import BaseModel

from api.db import connect, BASE_DIR

router = APIRouter()

# Tests point NUVOPAY_LOG at a throwaway file so they never dirty the local log.
LOG_PATH = Path(os.environ.get("NUVOPAY_LOG", BASE_DIR / "ops" / "logs" / "api.log"))


class ChargeRequest(BaseModel):
    amount_cents: int
    currency: str = "usd"
    card_brand: str
    card_last4: str
    merchant: str
    customer_id: str
    fraud_flagged: bool = False


def log_request(event: dict):
    """Append one structured JSON line to ops/logs/api.log."""
    LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(LOG_PATH, "a") as f:
        f.write(json.dumps(event) + "\n")


@router.post("/charge", status_code=201)
def create_charge(body: ChargeRequest, idempotency_key: str | None = Header(default=None)):
    txn_id = "txn_" + uuid.uuid4().hex[:16]
    created_at = datetime.now(timezone.utc).isoformat()

    log_request({
        "ts": created_at,
        "route": "/charge",
        "idempotency_key": idempotency_key,
        "customer_id": body.customer_id,
        "amount_cents": body.amount_cents,
        "status": 201,
    })

    conn = connect()
    conn.execute(
        "INSERT INTO transactions "
        "(id, customer_id, merchant, amount_cents, currency, card_brand, card_last4, "
        " idempotency_key, status, fraud_flagged, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'succeeded', ?, ?)",
        (txn_id, body.customer_id, body.merchant, body.amount_cents, body.currency,
         body.card_brand, body.card_last4, idempotency_key, int(body.fraud_flagged), created_at),
    )
    conn.commit()
    conn.close()

    return {
        "id": txn_id,
        "customer_id": body.customer_id,
        "merchant": body.merchant,
        "amount_cents": body.amount_cents,
        "currency": body.currency,
        "card_brand": body.card_brand,
        "card_last4": body.card_last4,
        "idempotency_key": idempotency_key,
        "status": "succeeded",
        "fraud_flagged": body.fraud_flagged,
        "created_at": created_at,
    }
