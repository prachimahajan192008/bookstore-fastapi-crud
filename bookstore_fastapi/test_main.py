from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_check() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_list_and_filter_books() -> None:
    response = client.get("/books", params={"genre": "Engineering", "in_stock": True})
    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] >= 2
    assert all(item["genre"] == "Engineering" and item["stock"] > 0 for item in payload["items"])


def test_crud_lifecycle_and_validation() -> None:
    # 1. Create book -> 201 Created
    create_resp = client.post(
        "/books",
        json={
            "title": "Clean Architecture",
            "author": "Robert C. Martin",
            "isbn": "978-0-13-449416-6",
            "genre": "Engineering",
            "published_year": 2017,
            "price": 36.5,
            "stock": 7,
            "pages": 432,
            "rating": 4.7,
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    book_id = created["id"]
    assert created["isbn"] == "9780134494166"

    # 2. Duplicate ISBN -> 409 Conflict
    dup_resp = client.post(
        "/books",
        json={
            "title": "Duplicate",
            "author": "Test",
            "isbn": "9780134494166",
            "genre": "Engineering",
            "published_year": 2020,
            "price": 19.99,
            "stock": 1,
            "pages": 120,
        },
    )
    assert dup_resp.status_code == 409

    # 3. Update book -> 200 OK
    put_resp = client.put(f"/books/{book_id}", json={"price": 39.0, "stock": 12})
    assert put_resp.status_code == 200
    assert put_resp.json()["price"] == 39.0
    assert put_resp.json()["stock"] == 12

    # 4. Invalid payload -> 422 Unprocessable Entity
    bad_resp = client.post(
        "/books",
        json={
            "title": "",
            "author": "Test",
            "isbn": "invalid-isbn",
            "genre": "Engineering",
            "published_year": 1200,
            "price": -10,
            "stock": -1,
            "pages": 0,
        },
    )
    assert bad_resp.status_code == 422

    # 5. Delete book -> 204 No Content, then 404 Not Found
    del_resp = client.delete(f"/books/{book_id}")
    assert del_resp.status_code == 204

    get_missing = client.get(f"/books/{book_id}")
    assert get_missing.status_code == 404
