"""NovaPay API — wires the routers together and creates the DB on startup."""
from fastapi import FastAPI

from api import charges, customers, metrics, refunds, transactions
from api.db import init_db

app = FastAPI(title="NovaPay API")

init_db()

app.include_router(charges.router)
app.include_router(refunds.router)
app.include_router(transactions.router)
app.include_router(metrics.router)
app.include_router(customers.router)
