# BookStore & Notes Relational REST API (FastAPI + SQLAlchemy + SQLite)

An asynchronous, disk-persistent CRUD REST API built with Pydantic schema validation, SQLite relational persistence (`Users -> Notes <- Books`), query filtering, and interactive Swagger UI (`/docs`) documentation.

This repository includes:
- **`bookstore_fastapi/`** — The Python 3 + FastAPI + SQLAlchemy 2.0 Async + `aiosqlite` + Pydantic v2 backend and `pytest` suite (`database.py`, `models.py`, `schemas.py`, `seed.py`, `main.py`).
- **Interactive API Workbench (`src/`, `server.ts`)** — A full-stack TypeScript + Express + React web interface backed by a persistent SQLite database (`data/bookstore.db`), interactive Swagger UI (`/docs`), a **Users & Notes** relational join explorer (`/notes`), and an automated CRUD & `422` Validation Lab.

---

## Features

- **Persistent SQLite Storage Across Restarts**: Replaces in-memory state with file-backed SQLite (`WAL` mode + `PRAGMA foreign_keys = ON`) so users, books, and notes persist across server restarts.
- **Relational Data Models & Joins (`Users -> Notes <- Books`)**: Foreign-key relationships with `ON DELETE CASCADE`, `INNER JOIN` queries on `/api/notes`, and one-to-many eager-loaded user notes on `/api/users` and `/api/users/{user_id}`.
- **Async SQLAlchemy Session Injection**: `database.py` provides `create_async_engine`, `AsyncSessionLocal`, and `get_db()` dependency injection; `models.py` defines declarative ORM models; `schemas.py` defines Pydantic v2 response DTOs (`from_attributes=True`).
- **Strict Validation & Semantic Status Codes**: Validates ISBN-10/13, email format, numeric bounds, duplicate constraints (`409 Conflict`), missing foreign keys or records (`404 Not Found`), and structured `422 Unprocessable Entity` payloads.
- **Interactive Swagger UI (`/docs`)**: Auto-generated OpenAPI 3.1.0 specification at `/openapi.json` and interactive endpoint testing at `/docs`.

---

## Project Structure

```text
.
├── bookstore_fastapi/         # Python FastAPI + SQLAlchemy Async + SQLite implementation
│   ├── database.py            # Async engine, sessionmaker, PRAGMA foreign_keys, get_db()
│   ├── models.py              # Declarative ORM models (User, Book, Note)
│   ├── schemas.py             # Pydantic v2 input schemas & ORM response DTOs
│   ├── seed.py                # Idempotent startup seeding when tables are empty
│   ├── main.py                # FastAPI routes with Depends(get_db) & relational joins
│   ├── test_main.py           # Pytest suite verifying SQLite persistence & joins
│   ├── requirements.txt       # Python dependencies
│   └── README.md              # Python setup instructions
├── server/
│   └── bookstore.ts           # Persistent SQLite repository, Zod validation, OpenAPI 3.1 spec
├── server.ts                  # Express server & Vite middleware on port 3000
├── src/                       # React + TypeScript API Workbench & Swagger UI
└── README.md
```

---

## Running the FastAPI Server (Python 3)

```bash
cd bookstore_fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Once running, open:
- **Swagger UI**: `http://127.0.0.1:8000/docs`
- **Database Persistence Info**: `http://127.0.0.1:8000/db-info`
- **OpenAPI JSON**: `http://127.0.0.1:8000/openapi.json`

Run the automated Python test suite:

```bash
pytest -v
```

---

## Running the Interactive Web Workbench (Node.js)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the catalog workbench, `http://localhost:3000/notes` for relational Users & Notes, or `http://localhost:3000/docs` for the interactive Swagger UI.

---

## API Endpoints Summary

| Method | FastAPI Path | Workbench Path | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | `/api/health` | Service health check |
| `GET` | `/db-info` | `/api/db-info` | SQLite engine, foreign keys pragma, and row counts |
| `GET` | `/books` | `/api/books` | List, filter, sort, and paginate books |
| `POST` | `/books` | `/api/books` | Create a new book (`201 Created`) |
| `GET` | `/books/{book_id}` | `/api/books/{book_id}` | Fetch a single book by ID (`200` / `404`) |
| `PUT` | `/books/{book_id}` | `/api/books/{book_id}` | Update book fields (`200` / `404` / `409`) |
| `DELETE` | `/books/{book_id}` | `/api/books/{book_id}` | Delete a book (`204 No Content` / `404`) |
| `GET` | `/users` | `/api/users` | List users with joined reading notes |
| `POST` | `/users` | `/api/users` | Create a user (`201` / `409`) |
| `GET` | `/users/{user_id}` | `/api/users/{user_id}` | Fetch a user and their joined notes |
| `GET` | `/notes` | `/api/notes` | List notes joined with user and book metadata |
| `POST` | `/notes` | `/api/notes` | Create a relational note (`201` / `404` FK check) |
| `PUT` | `/notes/{note_id}` | `/api/notes/{note_id}` | Update note title, content, or pinned state |
| `DELETE` | `/notes/{note_id}` | `/api/notes/{note_id}` | Delete a note (`204 No Content` / `404`) |
| `GET` | `/openapi.json` | `/openapi.json` | OpenAPI 3.1.0 specification JSON |
| `GET` | `/docs` | `/docs` | Interactive Swagger UI |

---

## Example Requests (`curl`)

Create a user and a book-linked relational note:

```bash
curl -X POST "http://127.0.0.1:8000/users" \
  -H "Content-Type: application/json" \
  -d '{"name": "Priya Nair", "email": "priya.nair@example.edu", "role": "reader"}'

curl -X POST "http://127.0.0.1:8000/notes" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 1,
    "book_id": 1,
    "title": "Isolation Levels",
    "content": "Review snapshot isolation guarantees across SQLite transactions.",
    "pinned": true
  }'
```

Query joined notes and SQLite persistence status:

```bash
curl "http://127.0.0.1:8000/notes?user_id=1&pinned=true"
curl "http://127.0.0.1:8000/db-info"
```

