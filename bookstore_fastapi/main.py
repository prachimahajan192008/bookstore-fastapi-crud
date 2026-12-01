from __future__ import annotations

from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Path, Query, Response, status

from schemas import (
    BookCreate,
    BookGenre,
    BookListResponse,
    BookResponse,
    BookUpdate,
    ErrorMessage,
)
from storage import AsyncBookStore, DuplicateISBNError

app = FastAPI(
    title="BookStore REST API",
    description=(
        "Asynchronous CRUD REST API for managing a book catalog with strict "
        "Pydantic v2 schema validation, query filtering, and automatic OpenAPI docs."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

store = AsyncBookStore()


@app.get("/health", tags=["System"], summary="Health Check")
async def health_check() -> dict[str, str]:
    """Verify the FastAPI service is running and responsive."""
    return {"status": "ok", "service": "bookstore-api", "version": app.version}


@app.get(
    "/books",
    response_model=BookListResponse,
    tags=["Books"],
    summary="List & Filter Books",
)
async def list_books(
    search: Annotated[str | None, Query(max_length=100, description="Search title, author, or ISBN")] = None,
    author: Annotated[str | None, Query(max_length=120, description="Filter by author substring")] = None,
    genre: Annotated[BookGenre | None, Query(description="Filter by exact genre")] = None,
    min_price: Annotated[float | None, Query(ge=0, description="Minimum unit price")] = None,
    max_price: Annotated[float | None, Query(ge=0, description="Maximum unit price")] = None,
    in_stock: Annotated[bool | None, Query(description="Filter by stock availability")] = None,
    sort_by: Annotated[Literal["id", "title", "price", "published_year", "stock", "rating"], Query()] = "id",
    order: Annotated[Literal["asc", "desc"], Query()] = "asc",
    skip: Annotated[int, Query(ge=0, description="Pagination offset")] = 0,
    limit: Annotated[int, Query(ge=1, le=100, description="Maximum items to return")] = 20,
) -> BookListResponse:
    """Retrieve a paginated, filtered, and sorted collection of books."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="min_price cannot exceed max_price",
        )

    items, total = await store.list_books(
        search=search,
        author=author,
        genre=genre,
        min_price=min_price,
        max_price=max_price,
        in_stock=in_stock,
        sort_by=sort_by,
        order=order,
        skip=skip,
        limit=limit,
    )
    return BookListResponse(items=items, total=total, skip=skip, limit=limit)


@app.post(
    "/books",
    response_model=BookResponse,
    status_code=status.HTTP_201_CREATED,
    responses={409: {"model": ErrorMessage, "description": "Duplicate ISBN"}},
    tags=["Books"],
    summary="Create a Book",
)
async def create_book(payload: BookCreate, response: Response) -> BookResponse:
    """Validate and insert a new book into the catalog."""
    try:
        created = await store.create_book(payload)
    except DuplicateISBNError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    response.headers["Location"] = f"/books/{created.id}"
    return created


@app.get(
    "/books/{book_id}",
    response_model=BookResponse,
    responses={404: {"model": ErrorMessage, "description": "Book not found"}},
    tags=["Books"],
    summary="Get Book by ID",
)
async def get_book(
    book_id: Annotated[int, Path(ge=1, description="Unique integer book ID")],
) -> BookResponse:
    """Fetch a single book record by its unique identifier."""
    book = await store.get_book(book_id)
    if book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return book


@app.put(
    "/books/{book_id}",
    response_model=BookResponse,
    responses={
        404: {"model": ErrorMessage, "description": "Book not found"},
        409: {"model": ErrorMessage, "description": "Duplicate ISBN"},
    },
    tags=["Books"],
    summary="Update a Book",
)
async def update_book(
    book_id: Annotated[int, Path(ge=1, description="Unique integer book ID")],
    payload: BookUpdate,
) -> BookResponse:
    """Update fields on an existing book using validated Pydantic constraints."""
    try:
        updated = await store.update_book(book_id, payload)
    except DuplicateISBNError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return updated


@app.delete(
    "/books/{book_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": ErrorMessage, "description": "Book not found"}},
    tags=["Books"],
    summary="Delete a Book",
)
async def delete_book(
    book_id: Annotated[int, Path(ge=1, description="Unique integer book ID")],
) -> Response:
    """Remove a book from the catalog by ID."""
    deleted = await store.delete_book(book_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Book with id {book_id} not found",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
