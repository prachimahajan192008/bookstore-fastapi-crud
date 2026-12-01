# BookStore REST API (FastAPI + Pydantic v2)

Asynchronous CRUD REST API with automatic OpenAPI / Swagger UI documentation, strict Pydantic schema validation, query filtering, and proper HTTP status codes.

## Local Setup

```bash
cd bookstore_fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run the API Server

```bash
uvicorn main:app --reload --port 8000
```

- Interactive Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc Documentation: `http://127.0.0.1:8000/redoc`
- OpenAPI JSON Schema: `http://127.0.0.1:8000/openapi.json`

## Run Automated Tests

```bash
pytest -v
```
