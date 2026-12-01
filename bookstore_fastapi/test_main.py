from fastapi.testclient import TestClient

from main import app


def test_sqlite_persistence_and_relational_joins() -> None:
    with TestClient(app) as client:
        # 1. Verify SQLite engine and foreign keys
        db_info = client.get("/db-info")
        assert db_info.status_code == 200
        assert db_info.json()["foreign_keys_enabled"] is True

        # 2. Create a user
        user_resp = client.post(
            "/users",
            json={"name": "Priya Nair", "email": "priya.nair@example.edu", "role": "reader"},
        )
        assert user_resp.status_code in (201, 409)
        users = client.get("/users").json()
        user_id = users[-1]["id"]

        # 3. Create a book
        book_resp = client.post(
            "/books",
            json={
                "title": "SQLAlchemy Essentials",
                "author": "Jason Myers",
                "isbn": "9781491901984",
                "genre": "Engineering",
                "published_year": 2015,
                "price": 39.99,
                "stock": 6,
                "pages": 250,
            },
        )
        assert book_resp.status_code in (201, 409)
        books = client.get("/books", params={"search": "SQLAlchemy"}).json()["items"]
        book_id = books[0]["id"]

        # 4. Create a relational note linking user_id + book_id
        note_resp = client.post(
            "/notes",
            json={
                "user_id": user_id,
                "book_id": book_id,
                "title": "ORM Async Session Pattern",
                "content": "Verified foreign key join across users and books tables.",
                "pinned": True,
            },
        )
        assert note_resp.status_code == 201
        note_data = note_resp.json()
        assert note_data["book_title"] == "SQLAlchemy Essentials"
        assert "user_name" in note_data

        # 5. Clean up created note
        del_note = client.delete(f"/notes/{note_data['id']}")
        assert del_note.status_code == 204
