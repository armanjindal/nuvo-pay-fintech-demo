"""Load generator for NovaPay.

Synthesizes realistic charge traffic against the API and writes every attempt to
a CSV. A fraction of requests "time out client-side" and retry with the SAME
idempotency key: against the buggy API those retries create duplicate charges;
against the fixed API they return the original charge and create none.

The CSV gets synthetic timestamps spread over --window-hours ending now, with a
retry storm that begins --onset of the way through the window and is still
running at the end — so the export reads as a real incident: quiet baseline,
clear inflection point, still happening at export time.

Usage:
    python loadgen/generate.py --rps 20 --duration 20 \
        --window-hours 72 --onset 0.6 --retry-rate 0.35 \
        --csv analysis/transactions.csv
"""
import argparse
import csv
import random
import time
import uuid
from datetime import datetime, timedelta, timezone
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


def send(client, writer, charge, key, is_retry, ts):
    """POST one charge attempt and record it (and its result) to the CSV."""
    try:
        resp = client.post("/charge", json=charge, headers={"Idempotency-Key": key})
        status = resp.status_code
    except httpx.HTTPError:
        status = 0  # treated as a client-side failure
    writer.writerow({
        "ts": ts.isoformat(),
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
    parser.add_argument("--duration", type=float, default=20, help="seconds to run")
    parser.add_argument("--retry-rate", type=float, default=0.35,
                        help="retry rate during the incident (after --onset)")
    parser.add_argument("--base-retry-rate", type=float, default=0.02,
                        help="background retry rate before the incident begins")
    parser.add_argument("--window-hours", type=float, default=72,
                        help="synthetic CSV time window ending now")
    parser.add_argument("--onset", type=float, default=0.6,
                        help="fraction of the window at which the retry storm begins")
    parser.add_argument("--csv", default="analysis/transactions.csv")
    parser.add_argument("--url", default="http://localhost:8000")
    args = parser.parse_args()

    Path(args.csv).parent.mkdir(parents=True, exist_ok=True)

    window_end = datetime.now(timezone.utc)
    window_start = window_end - timedelta(hours=args.window_hours)

    checkouts = retries = 0
    with open(args.csv, "w", newline="") as f, \
            httpx.Client(base_url=args.url, timeout=5) as client:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDS)
        writer.writeheader()

        start = time.time()
        deadline = start + args.duration
        while time.time() < deadline:
            charge = random_charge()
            key = "ik_" + uuid.uuid4().hex[:12]

            # Map progress through the run onto the synthetic incident window.
            progress = min((time.time() - start) / args.duration, 1.0)
            ts = window_start + timedelta(hours=args.window_hours * progress)

            send(client, writer, charge, key, is_retry=False, ts=ts)
            checkouts += 1

            # Client-side timeout: the client resends the SAME request 1-3 times.
            # Rare background noise before the incident onset; a storm after it.
            rate = args.retry_rate if progress >= args.onset else args.base_retry_rate
            if random.random() < rate:
                for _ in range(random.randint(1, 3)):
                    ts = ts + timedelta(seconds=random.uniform(2, 45))
                    send(client, writer, charge, key, is_retry=True, ts=ts)
                    retries += 1

            time.sleep(1 / args.rps)

    onset_at = window_start + timedelta(hours=args.window_hours * args.onset)
    print(f"{checkouts} checkouts + {retries} retries "
          f"({checkouts + retries} total attempts) -> {args.csv}")
    print(f"synthetic window: {window_start:%Y-%m-%d %H:%M} -> {window_end:%Y-%m-%d %H:%M} UTC, "
          f"incident onset ~{onset_at:%Y-%m-%d %H:%M} UTC")


if __name__ == "__main__":
    main()
