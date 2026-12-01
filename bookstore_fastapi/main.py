from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Path, Query, Response, status
from sqlalchemy import asc, desc, func, or_, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from database import AsyncSessionLocal, DATABASE_URL, get_db, init_db
from models import Book, Note, User
from schemas import (
    BookCreate,
    BookGenre,
    BookListResponse,
    BookResponse,
    BookUpdate,
    DatabaseStatusResponse,
    ErrorMessage,
    NoteCreate,
    NoteListResponse,
    NoteUpdate,
    NoteWithRelationsResponse,
    UserCreate,
    UserResponse,
    UserWithNotesResponse,
)
from seed import seed_database_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_database_if_empty(session)
    yield


app = FastAPI(
    title="BookStore & Notes Relational REST API",
    description=(
        "Persistent asynchronous REST API backed by SQLAlchemy 2.0 ORM and SQLite, "
        "featuring relational Users -> Notes <- Books models, async session injection, "
        "and automatic OpenAPI documentation."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


def _serialize_note_with_relations(note: Note) -> NoteWithRelationsResponse:
    return NoteWithRelationsResponse(
        id=note.id,
        user_id=note.user_id,
        book_id=note.book_id,
        title=note.title,
        content=note.content,
        pinned=note.pinned,
        user_name=note.user.name,
        user_email=note.user.email,
        book_title=note.book.title,
        book_isbn=note.book.isbn,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


@app.get("/health", tags=["System"], summary="Health Check")
async def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "bookstore-sqlalchemy-api", "version": app.version}


@app.get("/db-info", response_model=DatabaseStatusResponse, tags=["System"], summary="Database Persistence Status")
async def get_db_info(db: AsyncSession = Depends(get_db)) -> DatabaseStatusResponse:
    fk_enabled = bool(await db.scalar(text("PRAGMA foreign_keys"))) if DATABASE_URL.startswith("sqlite") else True
    users_count = await db.scalar(select(func.count(User.id))) or 0
    books_count = await db.scalar(select(func.count(Book.id))) or 0
    notes_count = await db.scalar(select(func.count(Note.id))) or 0
    return DatabaseStatusResponse(
        engine="SQLAlchemy 2.0 Async + SQLite",
        database_url=DATABASE_URL,
        foreign_keys_enabled=fk_enabled,
        users_count=users_count,
        books_count=books_count,
        notes_count=notes_count,
    )


# --- User Endpoints ---

@app.get("/users", response_model=list[UserWithNotesResponse], tags=["Users"], summary="List Users with Joined Notes")
async def list_users(db: AsyncSession = Depends(get_db)) -> list[UserWithNotesResponse]:
    stmt = select(User).options(selectinload(User.notes)).order_by(asc(User.id))
    result = await db.scalars(stmt)
    return [UserWithNotesResponse.model_validate(u) for u in result.all()]


@app.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"model": ErrorMessage}},
    tags=["Users"],
    summary="Create User",
)
async def create_user(payload: UserCreate, db: AsyncSession = Depends(get_db)) -> UserResponse:
    user = User(**payload.model_dump())
    db.add(user)
    try:
        await db.commit()
        await db.refresh(user)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A user with email '{payload.email}' already exists.",
        ) from exc
    return UserResponse.model_validate(user)


@app.get(
    "/users/{user_id}",
    response_model=UserWithNotesResponse,
    responses={404: {"model": ErrorMessage}},
    tags=["Users"],
    summary="Get User with Relational Notes",
)
async def get_user(
    user_id: Annotated[int, Path(ge=1)],
    db: AsyncSession = Depends(get_db),
) -> UserWithNotesResponse:
    stmt = select(User).options(selectinload(User.notes)).where(User.id == user_id)
    user = await db.scalar(stmt)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User {user_id} not found")
    return UserWithNotesResponse.model_validate(user)


# --- Book Endpoints ---

@app.get("/books", response_model=BookListResponse, tags=["Books"], summary="List & Filter Books")
async def list_books(
    search: Annotated[str | None, Query(max_length=100)] = None,
    author: Annotated[str | None, Query(max_length=120)] = None,
    genre: BookGenre | None = None,
    min_price: Annotated[float | None, Query(ge=0)] = None,
    max_price: Annotated[float | None, Query(ge=0)] = None,
    in_stock: bool | None = None,
    sort_by: Literal["id", "title", "price", "published_year", "stock", "rating"] = "id",
    order: Literal["asc", "desc"] = "asc",
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    db: AsyncSession = Depends(get_db),
) -> BookListResponse:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="min_price cannot exceed max_price")

    stmt = select(Book)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Book.title.ilike(pattern), Book.author.ilike(pattern), Book.isbn.ilike(pattern)))
    if author:
        stmt = stmt.where(Book.author.ilike(f"%{author.strip()}%"))
    if genre is not None:
        stmt = stmt.where(Book.genre == genre.value)
    if min_price is not None:
        stmt = stmt.where(Book.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Book.price <= max_price)
    if in_stock is True:
        stmt = stmt.where(Book.stock > 0)
    elif in_stock is False:
        stmt = stmt.where(Book.stock == 0)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = await db.scalar(count_stmt) or 0

    sort_col = getattr(Book, sort_by, Book.id)
    stmt = stmt.order_by(desc(sort_col) if order == "desc" else asc(sort_col)).offset(skip).limit(limit)
    rows = (await db.scalars(stmt)).all()
    return BookListResponse(items=[BookResponse.model_validate(b) for b in rows], total=total, skip=skip, limit=limit)


@app.post(
    "/books",
    response_model=BookResponse,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"model": ErrorMessage}},
    tags=["Books"],
    summary="Create a Book",
)
async def create_book(
    payload: BookCreate,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> BookResponse:
    book = Book(**payload.model_dump(mode="json"))
    db.add(book)
    try:
        await db.commit()
        await db.refresh(book)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A book with ISBN '{payload.isbn}' already exists.",
        ) from exc

    response.headers["Location"] = f"/books/{book.id}"
    return BookResponse.model_validate(book)


@app.get("/books/{book_id}", response_model=BookResponse, responses={404: {"model": ErrorMessage}}, tags=["Books"])
async def get_book(book_id: Annotated[int, Path(ge=1)], db: AsyncSession = Depends(get_db)) -> BookResponse:
    book = await db.get(Book, book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Book with id {book_id} not found")
    return BookResponse.model_validate(book)


@app.put(
    "/books/{book_id}",
    response_model=BookResponse,
    responses={404: {"model": ErrorMessage}, 409: {"model": ErrorMessage}},
    tags=["Books"],
)
async def update_book(
    book_id: Annotated[int, Path(ge=1)],
    payload: BookUpdate,
    db: AsyncSession = Depends(get_db),
) -> BookResponse:
    book = await db.get(Book, book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Book with id {book_id} not found")

    for field, value in payload.model_dump(exclude_unset=True, mode="json").items():
        setattr(book, field, value)

    try:
        await db.commit()
        await db.refresh(book)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Duplicate ISBN conflict") from exc

    return BookResponse.model_validate(book)


@app.delete("/books/{book_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Books"])
async def delete_book(book_id: Annotated[int, Path(ge=1)], db: AsyncSession = Depends(get_db)) -> Response:
    book = await db.get(Book, book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Book with id {book_id} not found")
    await db.delete(book)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Relational Notes Endpoints (JOIN Users + Books) ---

@app.get("/notes", response_model=NoteListResponse, tags=["Notes"], summary="List Notes with User & Book Joins")
async def list_notes(
    user_id: Annotated[int | None, Query(ge=1)] = None,
    book_id: Annotated[int | None, Query(ge=1)] = None,
    pinned: bool | None = None,
    search: Annotated[str | None, Query(max_length=100)] = None,
    db: AsyncSession = Depends(get_db),
) -> NoteListResponse:
    stmt = select(Note).options(joinedload(Note.user), joinedload(Note.book))
    if user_id is not None:
        stmt = stmt.where(Note.user_id == user_id)
    if book_id is not None:
        stmt = stmt.where(Note.book_id == book_id)
    if pinned is not None:
        stmt = stmt.where(Note.pinned == pinned)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Note.title.ilike(pattern), Note.content.ilike(pattern)))

    stmt = stmt.order_by(desc(Note.pinned), desc(Note.id))
    rows = (await db.scalars(stmt)).all()
    items = [_serialize_note_with_relations(n) for n in rows]
    return NoteListResponse(items=items, total=len(items))


@app.post(
    "/notes",
    response_model=NoteWithRelationsResponse,
    status_code=status.HTTP_201_CREATED,
    responses={404: {"model": ErrorMessage}},
    tags=["Notes"],
    summary="Create Relational Reading Note",
)
async def create_note(payload: NoteCreate, db: AsyncSession = Depends(get_db)) -> NoteWithRelationsResponse:
    user = await db.get(User, payload.user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Referenced user_id {payload.user_id} not found")
    book = await db.get(Book, payload.book_id)
    if book is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Referenced book_id {payload.book_id} not found")

    note = Note(**payload.model_dump())
    db.add(note)
    await db.commit()

    stmt = select(Note).options(joinedload(Note.user), joinedload(Note.book)).where(Note.id == note.id)
    hydrated = await db.scalar(stmt)
    return _serialize_note_with_relations(hydrated)


@app.put(
    "/notes/{note_id}",
    response_model=NoteWithRelationsResponse,
    responses={404: {"model": ErrorMessage}},
    tags=["Notes"],
    summary="Update Note",
)
async def update_note(
    note_id: Annotated[int, Path(ge=1)],
    payload: NoteUpdate,
    db: AsyncSession = Depends(get_db),
) -> NoteWithRelationsResponse:
    stmt = select(Note).options(joinedload(Note.user), joinedload(Note.book)).where(Note.id == note_id)
    note = await db.scalar(stmt)
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Note {note_id} not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(note, field, value)

    await db.commit()
    await db.refresh(note)
    return _serialize_note_with_relations(note)


@app.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Notes"], summary="Delete Note")
async def delete_note(note_id: Annotated[int, Path(ge=1)], db: AsyncSession = Depends(get_db)) -> Response:
    note = await db.get(Note, note_id)
    if note is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Note {note_id} not found")
    await db.delete(note)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
