from __future__ import annotations

import re
from datetime import datetime
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class BookGenre(str, Enum):
    FICTION = "Fiction"
    NON_FICTION = "Non-Fiction"
    SCIENCE = "Science"
    ENGINEERING = "Engineering"
    HISTORY = "History"
    BIOGRAPHY = "Biography"
    PHILOSOPHY = "Philosophy"
    MYSTERY = "Mystery"


class UserRole(str, Enum):
    READER = "reader"
    CURATOR = "curator"
    ADMIN = "admin"


ISBN_REGEX = re.compile(r"^(?:97[89])?\d{9}[\dX]$")
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_and_validate_isbn(value: str) -> str:
    cleaned = value.replace("-", "").replace(" ", "").strip().upper()
    if not ISBN_REGEX.match(cleaned) or len(cleaned) not in (10, 13):
        raise ValueError("ISBN must be a valid 10-digit or 13-digit ISBN (hyphens allowed)")
    return cleaned


# --- User DTOs ---

class UserCreate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=120)]
    email: Annotated[str, Field(min_length=3, max_length=200)]
    role: UserRole = UserRole.READER

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Input must be a valid email address")
        return cleaned


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    created_at: datetime


class NoteSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    book_id: int
    title: str
    content: str
    pinned: bool
    created_at: datetime
    updated_at: datetime


class UserWithNotesResponse(UserResponse):
    notes: list[NoteSummary] = []


# --- Book DTOs ---

class BookBase(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=200)]
    author: Annotated[str, Field(min_length=1, max_length=120)]
    isbn: Annotated[str, Field(description="10 or 13-digit ISBN identifier")]
    genre: BookGenre
    published_year: Annotated[int, Field(ge=1450, le=2027)]
    price: Annotated[float, Field(gt=0, le=10000)]
    stock: Annotated[int, Field(ge=0, le=100000)]
    pages: Annotated[int, Field(ge=1, le=20000)]
    rating: Annotated[float, Field(ge=0.0, le=5.0)] = 4.5
    description: Annotated[str, Field(max_length=1000)] = ""

    @field_validator("title", "author", "description", mode="before")
    @classmethod
    def strip_strings(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("isbn")
    @classmethod
    def validate_isbn(cls, value: str) -> str:
        return normalize_and_validate_isbn(value)

    @field_validator("price", "rating")
    @classmethod
    def round_decimals(cls, value: float) -> float:
        return round(float(value), 2)


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    title: Annotated[str | None, Field(min_length=1, max_length=200)] = None
    author: Annotated[str | None, Field(min_length=1, max_length=120)] = None
    isbn: str | None = None
    genre: BookGenre | None = None
    published_year: Annotated[int | None, Field(ge=1450, le=2027)] = None
    price: Annotated[float | None, Field(gt=0, le=10000)] = None
    stock: Annotated[int | None, Field(ge=0, le=100000)] = None
    pages: Annotated[int | None, Field(ge=1, le=20000)] = None
    rating: Annotated[float | None, Field(ge=0.0, le=5.0)] = None
    description: Annotated[str | None, Field(max_length=1000)] = None

    @field_validator("title", "author", "description", mode="before")
    @classmethod
    def strip_optional_strings(cls, value: str | None) -> str | None:
        return value.strip() if isinstance(value, str) else value

    @field_validator("isbn")
    @classmethod
    def validate_optional_isbn(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_and_validate_isbn(value)


class BookResponse(BookBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class BookListResponse(BaseModel):
    items: list[BookResponse]
    total: int
    skip: int
    limit: int


# --- Relational Note DTOs (Users -> Notes <- Books) ---

class NoteCreate(BaseModel):
    user_id: Annotated[int, Field(ge=1, description="Foreign key to users.id")]
    book_id: Annotated[int, Field(ge=1, description="Foreign key to books.id")]
    title: Annotated[str, Field(min_length=1, max_length=160)]
    content: Annotated[str, Field(min_length=1, max_length=2000)]
    pinned: bool = False

    @field_validator("title", "content", mode="before")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value


class NoteUpdate(BaseModel):
    title: Annotated[str | None, Field(min_length=1, max_length=160)] = None
    content: Annotated[str | None, Field(min_length=1, max_length=2000)] = None
    pinned: bool | None = None

    @field_validator("title", "content", mode="before")
    @classmethod
    def strip_opt_text(cls, value: str | None) -> str | None:
        return value.strip() if isinstance(value, str) else value


class NoteWithRelationsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    book_id: int
    title: str
    content: str
    pinned: bool
    user_name: str
    user_email: str
    book_title: str
    book_isbn: str
    created_at: datetime
    updated_at: datetime


class NoteListResponse(BaseModel):
    items: list[NoteWithRelationsResponse]
    total: int


class DatabaseStatusResponse(BaseModel):
    engine: str
    database_url: str
    foreign_keys_enabled: bool
    users_count: int
    books_count: int
    notes_count: int


class ErrorMessage(BaseModel):
    detail: str
