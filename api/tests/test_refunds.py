"""Tests for POST /transactions/{id}/refund.  Run:  python -m pytest api/tests

The refund path ships working and green — it is the endpoint Beat 1 wires a UI to.
"""
import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["NOVAPAY_DB"] = os.path.join(_tmp, "test.db")
os.environ["NOVAPAY_LOG"] = os.path.join(_tmp, "api.log")

from fastapi.testclient import TestClient

from api.main import app

client = TestClient(app)

CHARGE = {
    "amount_cents": 4999,
    "currency": "usd",
    "card_brand": "visa",
    "card_last4": "4242",
    "merchant": "Acme Store",
    "customer_id": "cus_001",
}


def test_refund_flips_status_to_refunded():
    txn_id = client.post("/charge", json=CHARGE).json()["id"]
    r = client.post(f"/transactions/{txn_id}/refund")
    assert r.status_code == 200
    assert r.json()["status"] == "refunded"


def test_refund_unknown_transaction_is_404():
    r = client.post("/transactions/txn_does_not_exist/refund")
    assert r.status_code == 404


def test_cannot_refund_twice():
    txn_id = client.post("/charge", json=CHARGE).json()["id"]
    client.post(f"/transactions/{txn_id}/refund")
    r = client.post(f"/transactions/{txn_id}/refund")
    assert r.status_code == 409


def test_refund_writes_audit_record():
    txn_id = client.post("/charge", json=CHARGE).json()["id"]
    client.post(f"/transactions/{txn_id}/refund")

    refunds = client.get("/refunds").json()
    mine = [r for r in refunds if r["transaction_id"] == txn_id]
    assert len(mine) == 1
    assert mine[0]["amount_cents"] == CHARGE["amount_cents"]
    assert mine[0]["customer_id"] == CHARGE["customer_id"]


def test_refunds_history_is_newest_first():
    a = client.post("/charge", json=CHARGE).json()["id"]
    b = client.post("/charge", json=CHARGE).json()["id"]
    client.post(f"/transactions/{a}/refund")
    client.post(f"/transactions/{b}/refund")

    created = [r["created_at"] for r in client.get("/refunds").json()]
    assert created == sorted(created, reverse=True)


def test_refunding_a_duplicate_drops_it_from_the_metric():
    # Two identical charges = one outstanding duplicate.
    first = client.post("/charge", json=CHARGE).json()["id"]
    client.post("/charge", json=CHARGE)
    before = client.get("/metrics").json()["duplicates"]

    client.post(f"/transactions/{first}/refund")
    after = client.get("/metrics").json()["duplicates"]
    assert after == before - 1
