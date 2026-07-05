"""Load generator for NovaPay.

Synthesizes realistic charge traffic against the API and writes every attempt to
a CSV. A fraction of requests "time out client-side" and retry with the SAME
idempotency key: against the buggy API those retries create duplicate charges;
against the fixed API they return the original charge and create none.

Usage:
    python loadgen/generate.py --rps 20 --duration 60 --retry-rate 0.15 \
        --csv analysis/transactions.csv
"""
import argparse
import csv
import random
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import httpx

MERCHANTS = [
    "Acme Store", "Blue Bottle", "CloudKitchen", "DoorDash", "Etsy Shop",
    "FreshMart", "GadgetHub", "Hulu", "InstaCart", "Joe's Coffee",
    "Kindle Store", "Lyft", "MetroGym", "Netflix", "Oasis Water",
    "PetSmart", "Quicksilver", "RedBox", "Spotify", "TacoBell",
    "Uber", "Vudu", "Wayfair", "Xbox Live", "YogaWorks",
    "Zara", "Best Buy", "Chipotle", "Delta Air", "Everlane",
]
CARD_BRANDS = ["visa", "mastercard", "amex", "discover"]

CSV_FIELDS = [
    "ts", "customer_id", "merchant", "amount_cents", "card_brand",
    "idempotency_key", "http_status", "is_retry", "fraud_flagged",
]


def random_charge():
    """Build one realistic charge: log-normal amount, random customer/merchant/card."""
    dollars = random.lognormvariate(3.4, 0.8)  # median ~$30, long tail
    return {
        "amount_cents": max(50, int(dollars * 100)),
        "currency": "usd",
        "card_brand": random.choice(CARD_BRANDS),
        "card_last4": f"{random.randint(0, 9999):04d}",
        "merchant": random.choice(MERCHANTS),
        "customer_id": f"cus_{random.randint(0, 199):03d}",
        "fraud_flagged": random.random() < 0.02,  # ~2% flagged, powers the DS beat
    }


def send(client, writer, charge, key, is_retry):
    """POST one charge attempt and record it (and its result) to the CSV."""
    ts = datetime.now(timezone.utc).isoformat()
    try:
        resp = client.post("/charge", json=charge, headers={"Idempotency-Key": key})
        status = resp.status_code
    except httpx.HTTPError:
        status = 0  # treated as a client-side failure
    writer.writerow({
        "ts": ts,
        "customer_id": charge["customer_id"],
        "merchant": charge["merchant"],
        "amount_cents": charge["amount_cents"],
        "card_brand": charge["card_brand"],
        "idempotency_key": key,
        "http_status": status,
        "is_retry": is_retry,
        "fraud_flagged": charge["fraud_flagged"],
    })


def main():
    parser = argparse.ArgumentParser(description="Generate synthetic charge traffic.")
    parser.add_argument("--rps", type=float, default=20, help="charges per second")
    parser.add_argument("--duration", type=float, default=60, help="seconds to run")
    parser.add_argument("--retry-rate", type=float, default=0.15,
                        help="fraction of charges that time out and retry with the same key")
    parser.add_argument("--csv", default="analysis/transactions.csv")
    parser.add_argument("--url", default="http://localhost:8000")
    args = parser.parse_args()

    Path(args.csv).parent.mkdir(parents=True, exist_ok=True)

    checkouts = retries = 0
    with open(args.csv, "w", newline="") as f, \
            httpx.Client(base_url=args.url, timeout=5) as client:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDS)
        writer.writeheader()

        deadline = time.time() + args.duration
        while time.time() < deadline:
            charge = random_charge()
            key = "ik_" + uuid.uuid4().hex[:12]

            send(client, writer, charge, key, is_retry=False)
            checkouts += 1

            # Client-side timeout: the client resends the SAME request 1-3 times.
            if random.random() < args.retry_rate:
                for _ in range(random.randint(1, 3)):
                    send(client, writer, charge, key, is_retry=True)
                    retries += 1

            time.sleep(1 / args.rps)

    print(f"{checkouts} checkouts + {retries} retries "
          f"({checkouts + retries} total attempts) -> {args.csv}")


if __name__ == "__main__":
    main()
