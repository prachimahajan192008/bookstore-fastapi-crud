from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models import Book, Note, User


async def seed_database_if_empty(session: AsyncSession) -> None:
    """Populate initial relational users, books, and notes only when tables are empty."""
    user_count = await session.scalar(select(func.count(User.id)))
    book_count = await session.scalar(select(func.count(Book.id)))

    if (user_count or 0) > 0 or (book_count or 0) > 0:
        return

    users = [
        User(name="Aarav Mehta", email="aarav.mehta@example.edu", role="curator"),
        User(name="Elena Rostova", email="elena.rostova@example.edu", role="reader"),
        User(name="Marcus Vance", email="marcus.vance@example.edu", role="admin"),
    ]
    session.add_all(users)
    await session.flush()

    books = [
        Book(
            title="Designing Data-Intensive Applications",
            author="Martin Kleppmann",
            isbn="9781449373320",
            genre="Engineering",
            published_year=2017,
            price=49.99,
            stock=14,
            pages=611,
            rating=4.9,
            description="Foundational guide to distributed systems, replication, and stream processing.",
        ),
        Book(
            title="The Pragmatic Programmer",
            author="David Thomas & Andrew Hunt",
            isbn="9780135957059",
            genre="Engineering",
            published_year=2019,
            price=44.50,
            stock=9,
            pages=352,
            rating=4.8,
            description="20th anniversary edition covering timeless software craftsmanship practices.",
        ),
        Book(
            title="The Left Hand of Darkness",
            author="Ursula K. Le Guin",
            isbn="9780441478125",
            genre="Fiction",
            published_year=1969,
            price=16.95,
            stock=22,
            pages=304,
            rating=4.7,
            description="Classic Hainish Cycle novel exploring diplomacy and survival on Winter.",
        ),
        Book(
            title="The Structure of Scientific Revolutions",
            author="Thomas S. Kuhn",
            isbn="9780226458120",
            genre="Philosophy",
            published_year=1962,
            price=19.00,
            stock=5,
            pages=264,
            rating=4.6,
            description="Landmark analysis of scientific paradigms and epistemic shifts.",
        ),
    ]
    session.add_all(books)
    await session.flush()

    notes = [
        Note(
            user_id=users[0].id,
            book_id=books[0].id,
            title="Chapter 7: Transactions & Isolation",
            content="Compare snapshot isolation vs serializability trade-offs for inventory updates.",
            pinned=True,
        ),
        Note(
            user_id=users[1].id,
            book_id=books[2].id,
            title="Worldbuilding Motif Analysis",
            content="Notice how winter climate metaphors reinforce political ambiguity throughout Part II.",
            pinned=False,
        ),
        Note(
            user_id=users[2].id,
            book_id=books[1].id,
            title="Orthogonality Checklist",
            content="Keep database session factories decoupled from domain schemas via FastAPI Depends().",
            pinned=True,
        ),
    ]
    session.add_all(notes)
    await session.commit()
