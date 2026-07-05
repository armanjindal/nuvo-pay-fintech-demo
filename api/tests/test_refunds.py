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
