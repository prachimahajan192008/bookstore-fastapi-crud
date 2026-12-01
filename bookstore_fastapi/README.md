# BookStore & Notes REST API (FastAPI + SQLAlchemy Async + SQLite)

Persistent asynchronous REST API backed by SQLAlchemy 2.0 ORM and SQLite (`aiosqlite`), implementing relational `Users -> Notes <- Books` data models, async `AsyncSession` dependency injection, and automatic OpenAPI docs.

## Architecture

- `database.py` — Async SQLAlchemy engine (`sqlite+aiosqlite:///./bookstore.db`), `PRAGMA foreign_keys=ON`, `AsyncSessionLocal` sessionmaker, and `get_db()` dependency injector.
- `models.py` — SQLAlchemy 2.0 declarative ORM models (`User`, `Book`, `Note`) with foreign key constraints and `ON DELETE CASCADE` relationships.
- `schemas.py` — Pydantic v2 request schemas and ORM response DTOs (`from_attributes=True`).
- `seed.py` — Idempotent startup seeding when database tables are empty.
- `main.py` — FastAPI routes using `Depends(get_db)` and `joinedload` / `selectinload` relational joins.

## Local Setup & Run

```bash
cd bookstore_fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

- Interactive Swagger UI: `http://127.0.0.1:8000/docs`
- Database Status: `http://127.0.0.1:8000/db-info`
- Run Tests: `pytest -v`
