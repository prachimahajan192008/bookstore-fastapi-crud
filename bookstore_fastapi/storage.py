from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from schemas import BookCreate, BookGenre, BookResponse, BookUpdate


SEED_BOOKS: list[BookCreate] = [
    BookCreate(
        title="Designing Data-Intensive Applications",
        author="Martin Kleppmann",
        isbn="9781449373320",
        genre=BookGenre.ENGINEERING,
        published_year=2017,
        price=49.99,
        stock=14,
        pages=611,
        rating=4.9,
        description="Foundational guide to distributed systems, replication, and stream processing.",
    ),
    BookCreate(
        title="The Pragmatic Programmer",
        author="David Thomas & Andrew Hunt",
        isbn="9780135957059",
        genre=BookGenre.ENGINEERING,
        published_year=2019,
        price=44.50,
        stock=9,
        pages=352,
        rating=4.8,
        description="20th anniversary edition covering timeless software craftsmanship practices.",
    ),
    BookCreate(
        title="The Left Hand of Darkness",
        author="Ursula K. Le Guin",
        isbn="9780441478125",
        genre=BookGenre.FICTION,
        published_year=1969,
        price=16.95,
        stock=22,
        pages=304,
        rating=4.7,
        description="Classic Hainish Cycle novel exploring diplomacy and survival on Winter.",
    ),
    BookCreate(
        title="The Structure of Scientific Revolutions",
        author="Thomas S. Kuhn",
        isbn="9780226458120",
        genre=BookGenre.PHILOSOPHY,
        published_year=1962,
        price=19.00,
        stock=5,
        pages=264,
        rating=4.6,
        description="Landmark analysis of scientific paradigms and epistemic shifts.",
    ),
    BookCreate(
        title="Gödel, Escher, Bach: An Eternal Golden Braid",
        author="Douglas R. Hofstadter",
        isbn="9780465026562",
        genre=BookGenre.SCIENCE,
        published_year=1979,
        price=26.99,
        stock=0,
        pages=777,
        rating=4.8,
        description="A metaphorical fugue on minds and machines through formal systems.",
    ),
    BookCreate(
        title="The Warmth of Other Suns",
        author="Isabel Wilkerson",
        isbn="9780679763888",
        genre=BookGenre.HISTORY,
        published_year=2010,
        price=22.00,
        stock=11,
        pages=622,
        rating=4.9,
        description="Chronicle of the Great Migration told through three personal journeys.",
    ),
]


class DuplicateISBNError(Exception):
    pass


class AsyncBookStore:
    """Thread-safe / coroutine-safe asynchronous in-memory repository."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._books: dict[int, BookResponse] = {}
        self._next_id = 1
        self._seed()

    def _seed(self) -> None:
        now = datetime.now(timezone.utc)
        for item in SEED_BOOKS:
            book = BookResponse(
                id=self._next_id,
                created_at=now,
                updated_at=now,
                **item.model_dump(),
            )
            self._books[self._next_id] = book
            self._next_id += 1

    async def list_books(
        self,
        *,
        search: str | None = None,
        author: str | None = None,
        genre: BookGenre | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        in_stock: bool | None = None,
        sort_by: str = "id",
        order: str = "asc",
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[list[BookResponse], int]:
        async with self._lock:
            results = list(self._books.values())

        if search:
            q = search.lower().strip()
            results = [
                b for b in results
                if q in b.title.lower() or q in b.author.lower() or q in b.isbn.lower()
            ]
        if author:
            a = author.lower().strip()
            results = [b for b in results if a in b.author.lower()]
        if genre is not None:
            results = [b for b in results if b.genre == genre]
        if min_price is not None:
            results = [b for b in results if b.price >= min_price]
        if max_price is not None:
            results = [b for b in results if b.price <= max_price]
        if in_stock is True:
            results = [b for b in results if b.stock > 0]
        elif in_stock is False:
            results = [b for b in results if b.stock == 0]

        reverse = order.lower() == "desc"
        results.sort(key=lambda b: getattr(b, sort_by, b.id), reverse=reverse)
        total = len(results)
        return results[skip : skip + limit], total

    async def get_book(self, book_id: int) -> BookResponse | None:
        async with self._lock:
            return self._books.get(book_id)

    async def create_book(self, payload: BookCreate) -> BookResponse:
        async with self._lock:
            if any(b.isbn == payload.isbn for b in self._books.values()):
                raise DuplicateISBNError(f"A book with ISBN '{payload.isbn}' already exists.")
            now = datetime.now(timezone.utc)
            book = BookResponse(
                id=self._next_id,
                created_at=now,
                updated_at=now,
                **payload.model_dump(),
            )
            self._books[self._next_id] = book
            self._next_id += 1
            return book

    async def update_book(self, book_id: int, payload: BookUpdate) -> BookResponse | None:
        async with self._lock:
            existing = self._books.get(book_id)
            if existing is None:
                return None

            updates = payload.model_dump(exclude_unset=True)
            if "isbn" in updates and updates["isbn"] is not None:
                if any(b.isbn == updates["isbn"] and b.id != book_id for b in self._books.values()):
                    raise DuplicateISBNError(
                        f"Another book with ISBN '{updates['isbn']}' already exists."
                    )

            updated = existing.model_copy(
                update={**updates, "updated_at": datetime.now(timezone.utc)}
            )
            self._books[book_id] = updated
            return updated

    async def delete_book(self, book_id: int) -> bool:
        async with self._lock:
            return self._books.pop(book_id, None) is not None
