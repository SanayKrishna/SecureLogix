# SecureLogix

A log dashboard that makes tampering detectable. Every log entry is stored in PostgreSQL, and a SHA-256 hash of it is written to an Ethereum smart contract on a local Ganache chain. To verify an entry, the backend recomputes the hash from the database row and compares it with the one on chain. If someone edits the row afterwards, the two no longer match.

New logs also run through three simple anomaly rules, and anything they flag shows up as suspicious in the dashboard.

## How it works

**Writing a log.** `POST /logs/` needs both an admin JWT and an `X-API-Key` header. The backend saves the row, builds a canonical JSON string from its id, timestamp, event type, description and IP, hashes it with SHA-256, and calls `addLogHash` on the `SecurityLog` contract. The transaction hash is stored on the row.

**Verifying a log.** `GET /logs/{id}/verify` rebuilds the same JSON string from the current row, hashes it again, fetches the original transaction from the chain, decodes the hash that was sent with it, and returns both hashes and whether they match.

**Anomaly rules** (checked on every new log, in `app/main.py`):

| Rule | Fires when |
| --- | --- |
| Impossible travel | the same login description appears from a different IP within 5 minutes |
| After-hours login | a login happens between 22:00 and 06:00 IST |
| Failed logins before success | a successful login follows 3 or more failed logins from the same IP within 15 minutes |

**Users and roles.** Registration, login via OAuth2 password flow, JWT (HS256) access tokens with roles, and a profile page. Only admins can write logs; any logged-in user can read and verify them.

## Stack

- Backend: FastAPI, SQLAlchemy, PostgreSQL, web3.py, python-jose, passlib
- Chain: Solidity contract (`contracts/SecurityLog.sol`) on Ganache
- Frontend: React with Vite, plain CSS, light and dark themes

## Run it locally

You need Python 3.11+, Node 18+, PostgreSQL and Ganache (desktop or CLI on port 7545).

**1. Configuration.** Copy `backend/.env.example` to `backend/.env` and fill it in: the PostgreSQL `DATABASE_URL`, a random `JWT_SECRET_KEY` (32+ characters), a `LOG_API_KEY` for log writers, and a Ganache account's `GANACHE_PRIVATE_KEY`. The backend refuses to start if any of these are missing. Create the `logdb` database in PostgreSQL.

**2. Chain.** Start Ganache on `http://127.0.0.1:7545` (or set `GANACHE_URL`). On first start the backend deploys the contract from `contracts/abi.json` and `bytecode.json` and saves the address to `contract_address.txt`.

**3. Backend.**

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs on http://127.0.0.1:8000, with interactive docs at `/docs`.

**4. Sample data (optional).** Register an admin account, put its username and password in `.env` as `SEED_USERNAME` and `SEED_PASSWORD`, then run `python seed_db.py` with the backend up. It logs in through the API and creates 50 sample logs, so they all get anchored the normal way.

**5. Frontend.**

```bash
cd frontend
npm install
npm run dev
```

Copy `frontend/.env.example` to `frontend/.env` and set `VITE_LOG_API_KEY` to the same value as `LOG_API_KEY`, so the admin-only create-log form can write logs.

Open http://localhost:5173, register, log in, and use the verify button on any row.

## API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/users/register` | none | create an account |
| GET | `/users/check-username/{username}` | none | username availability |
| POST | `/token` | none | log in, returns a JWT |
| GET, PUT | `/users/me` | JWT | read or update your profile |
| POST | `/logs/` | admin JWT + API key | create and anchor a log |
| GET | `/logs/` | JWT | list logs, newest first |
| GET | `/logs/{id}/verify` | JWT | recompute and compare the hash |

## Limitations

This is a local demo:

- Ganache is a throwaway local chain. Anchoring only means something on a chain the log writer cannot rewrite.
- The anomaly rules are simple heuristics with fixed thresholds, and only the first rule that fires is recorded.
- `bcrypt` is pinned to 4.0.1 because `passlib` 1.7.4 fails on bcrypt 5.
