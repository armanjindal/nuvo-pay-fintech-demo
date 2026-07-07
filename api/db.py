"""SQLite data layer: one connection per request, plus first-run schema setup.

Boring on purpose — stdlib sqlite3, no ORM. Money is always integer cents.
"""
import os
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# Tests point NOVAPAY_DB at a throwaway file so they never touch demo data.
DB_PATH = Path(os.environ.get("NOVAPAY_DB", BASE_DIR / "novapay.db"))


def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # read rows like dicts
    return conn


def init_db():
    conn = connect()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS transactions (
            id              TEXT PRIMARY KEY,
            customer_id     TEXT NOT NULL,
            merchant        TEXT NOT NULL,
            amount_cents    INTEGER NOT NULL,
            currency        TEXT NOT NULL DEFAULT 'usd',
            card_brand      TEXT NOT NULL,
            card_last4      TEXT NOT NULL,
            idempotency_key TEXT,
            status          TEXT NOT NULL,
            fraud_flagged   INTEGER NOT NULL DEFAULT 0,
            created_at      TEXT NOT NULL
        )
        """
    )
    # Audit trail: one row per refund issued, so every refund is traceable and the
    # Refunds page can show a history with the time each one happened.
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS refunds (
            id              TEXT PRIMARY KEY,
            transaction_id  TEXT NOT NULL,
            customer_id     TEXT NOT NULL,
            merchant        TEXT NOT NULL,
            amount_cents    INTEGER NOT NULL,
            currency        TEXT NOT NULL DEFAULT 'usd',
            created_at      TEXT NOT NULL
        )
        """
    )
    conn.commit()
    conn.close()
