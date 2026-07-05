"""Tests for the read-only dashboard endpoints: list filters, detail, metrics, customers.

Run from the repo root:  python -m pytest api/tests
"""
import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["NOVAPAY_DB"] = os.path.join(_tmp, "test.db")
os.environ["NOVAPAY_LOG"] = os.path.join(_tmp, "api.log")

from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)


def charge(**overrides):
    body = {
        "amount_cents": 4999,
        "currency": "usd",
        "card_brand": "visa",
        "card_last4": "4242",
        "merchant": "Acme Store",
        "customer_id": "cus_001",
        "fraud_flagged": False,
    }
    body.update(overrides)
    return client.post("/charge", json=body, headers={"Idempotency-Key": "ik_" + str(id(overrides))})


def test_filter_by_status_and_search_and_flagged():
    charge(customer_id="cus_alpha", merchant="Zebra Co")
    flagged_id = charge(customer_id="cus_beta", fraud_flagged=True).json()["id"]
    client.post(f"/transactions/{flagged_id}/refund")

    assert all(t["status"] == "refunded" for t in client.get("/transactions?status=refunded").json())
    assert all("cus_alpha" in t["customer_id"] for t in client.get("/transactions?search=cus_alpha").json())
    assert all(t["fraud_flagged"] == 1 for t in client.get("/transactions?flagged=true").json())


def test_transaction_detail_200_and_404():
    txn_id = charge().json()["id"]
    assert client.get(f"/transactions/{txn_id}").json()["id"] == txn_id
    assert client.get("/transactions/txn_missing").status_code == 404


def test_metrics_counts_a_duplicate():
    # Two identical charges (same customer/merchant/amount/card) = one duplicate.
    charge(customer_id="cus_dup", amount_cents=1234, card_last4="9999")
    charge(customer_id="cus_dup", amount_cents=1234, card_last4="9999")
    m = client.get("/metrics").json()
    assert m["duplicates"] >= 1
    assert m["total"] >= 2
    assert m["gross_volume_cents"] > 0


def test_customers_rollup():
    charge(customer_id="cus_roll")
    rows = client.get("/customers").json()
    assert any(r["customer_id"] == "cus_roll" and r["txn_count"] >= 1 for r in rows)
