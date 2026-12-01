# BookStore REST API with Pydantic Validation

An asynchronous BookStore CRUD REST API featuring strict schema validation, query filtering, proper HTTP status codes, and interactive Swagger UI (`/docs`) documentation.

This repository includes:
- **`bookstore_fastapi/`** — The Python 3 + FastAPI + Pydantic v2 + Uvicorn backend and `pytest` suite.
- **Interactive API Workbench (`src/`, `server.ts`)** — A full-stack TypeScript + Express + React web interface with a live BookStore REST API, interactive Swagger UI (`/docs`), automated CRUD & `422` Validation Lab, and source code viewer.

---

## Features

- **Full CRUD Lifecycle**: Create, read, update, and delete book records (`POST`, `GET`, `PUT`, `DELETE`).
- **Strict Schema Validation**: Validates ISBN-10 / ISBN-13 format (with automatic hyphen/space normalization), title & author lengths, genre enums, publication year (`1450–2027`), positive pricing, non-negative stock, page counts, and ratings (`0.0–5.0`).
- **Query Filtering & Pagination**: Filter by `search`, `author`, `genre`, `min_price`, `max_price`, and `in_stock`, with sorting (`sort_by`, `order`) and pagination (`skip`, `limit`).
- **Semantic HTTP Status Codes**:
  - `200 OK` — Successful retrieval or update
  - `201 Created` — New book created (includes `Location` header)
  - `204 No Content` — Book deleted cleanly
  - `404 Not Found` — Requested book ID does not exist
  - `409 Conflict` — Duplicate ISBN detected
  - `422 Unprocessable Entity` — Structured Pydantic validation error payload
- **Auto-Generated OpenAPI & Swagger UI**: Interactive documentation served at `/docs` and raw OpenAPI schema at `/openapi.json`.

---

## Project Structure

```text
.
├── bookstore_fastapi/         # Python FastAPI + Pydantic v2 implementation
│   ├── main.py                # FastAPI routes, OpenAPI metadata, status codes
│   ├── schemas.py             # Pydantic v2 models & field validators
│   ├── storage.py             # Async coroutine-safe repository & seed data
│   ├── test_main.py           # Pytest suite covering CRUD, 404, 409, and 422
│   ├── requirements.txt       # Python dependencies
│   └── README.md              # Python setup instructions
├── server/
│   └── bookstore.ts           # REST repository, Zod validation, OpenAPI 3.1 spec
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
- **ReDoc**: `http://127.0.0.1:8000/redoc`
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

Open `http://localhost:3000` for the catalog workbench or `http://localhost:3000/docs` for the interactive Swagger UI.

---

## API Endpoints Summary

| Method | FastAPI Path | Workbench Path | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | `/api/health` | Service health check |
| `GET` | `/books` | `/api/books` | List, filter, sort, and paginate books |
| `POST` | `/books` | `/api/books` | Create a new book (`201 Created`) |
| `GET` | `/books/{book_id}` | `/api/books/{book_id}` | Fetch a single book by ID (`200` / `404`) |
| `PUT` | `/books/{book_id}` | `/api/books/{book_id}` | Update book fields (`200` / `404` / `409`) |
| `DELETE` | `/books/{book_id}` | `/api/books/{book_id}` | Delete a book (`204 No Content` / `404`) |
| `GET` | `/openapi.json` | `/openapi.json` | OpenAPI specification JSON |
| `GET` | `/docs` | `/docs` | Interactive Swagger UI |

---

## Example Requests (`curl`)

Create a book:

```bash
curl -X POST "http://127.0.0.1:8000/books" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Clean Architecture",
    "author": "Robert C. Martin",
    "isbn": "978-0-13-449416-6",
    "genre": "Engineering",
    "published_year": 2017,
    "price": 36.50,
    "stock": 12,
    "pages": 432,
    "rating": 4.7
  }'
```

Filter books by genre and stock availability:

```bash
curl "http://127.0.0.1:8000/books?genre=Engineering&in_stock=true&sort_by=price&order=asc"
```
