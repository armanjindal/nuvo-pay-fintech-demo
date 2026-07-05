"""Tests for POST /charge.  Run from the repo root:  python -m pytest api/tests

test_idempotent_retry_returns_original_charge is skipped on purpose (PAY-97) —
the known tech-debt fingerprint. Fixing the bug un-skips it and it passes.
"""
import os
import tempfile

# Point the API at throwaway files before importing it, so tests never touch demo data.
_tmp = tempfile.mkdtemp()
os.environ["NOVAPAY_DB"] = os.path.join(_tmp, "test.db")
os.environ["NOVAPAY_LOG"] = os.path.join(_tmp, "api.log")

import pytest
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


def test_charge_succeeds():
    r = client.post("/charge", json=CHARGE)
    assert r.status_code == 201
    assert r.json()["status"] == "succeeded"
    assert r.json()["amount_cents"] == 4999


@pytest.mark.skip(reason="TODO: PAY-97")
def test_idempotent_retry_returns_original_charge():
    headers = {"Idempotency-Key": "ik_retry_123"}
    first = client.post("/charge", json=CHARGE, headers=headers)
    second = client.post("/charge", json=CHARGE, headers=headers)
    # A retry with the same key must return the SAME charge, not a new one.
    assert second.status_code == 200
    assert first.json()["id"] == second.json()["id"]
