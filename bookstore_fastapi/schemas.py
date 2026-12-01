from __future__ import annotations

import re
from datetime import datetime, timezone
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator


class BookGenre(str, Enum):
    FICTION = "Fiction"
    NON_FICTION = "Non-Fiction"
    SCIENCE = "Science"
    ENGINEERING = "Engineering"
    HISTORY = "History"
    BIOGRAPHY = "Biography"
    PHILOSOPHY = "Philosophy"
    MYSTERY = "Mystery"


ISBN_REGEX = re.compile(r"^(?:97[89])?\d{9}[\dX]$")


def normalize_and_validate_isbn(value: str) -> str:
    cleaned = value.replace("-", "").replace(" ", "").strip().upper()
    if not ISBN_REGEX.match(cleaned) or len(cleaned) not in (10, 13):
        raise ValueError("ISBN must be a valid 10-digit or 13-digit ISBN (hyphens allowed)")
    return cleaned


class BookBase(BaseModel):
    title: Annotated[str, Field(min_length=1, max_length=200, description="Book title")]
    author: Annotated[str, Field(min_length=1, max_length=120, description="Primary author name")]
    isbn: Annotated[str, Field(description="10 or 13-digit ISBN identifier")]
    genre: BookGenre = Field(description="Primary catalog classification")
    published_year: Annotated[int, Field(ge=1450, le=2027, description="Year of publication")]
    price: Annotated[float, Field(gt=0, le=10000, description="Unit retail price in USD")]
    stock: Annotated[int, Field(ge=0, le=100000, description="Units currently available in inventory")]
    pages: Annotated[int, Field(ge=1, le=20000, description="Total page count")]
    rating: Annotated[float, Field(ge=0.0, le=5.0, description="Reader rating from 0.0 to 5.0")] = 4.5
    description: Annotated[str, Field(max_length=1000, description="Short catalog synopsis")] = ""

    @field_validator("title", "author", "description", mode="before")
    @classmethod
    def strip_strings(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("isbn")
    @classmethod
    def validate_isbn(cls, value: str) -> str:
        return normalize_and_validate_isbn(value)

    @field_validator("price", "rating")
    @classmethod
    def round_decimals(cls, value: float) -> float:
        return round(float(value), 2)


class BookCreate(BookBase):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "title": "Designing Data-Intensive Applications",
                "author": "Martin Kleppmann",
                "isbn": "9781449373320",
                "genre": "Engineering",
                "published_year": 2017,
                "price": 49.99,
                "stock": 18,
                "pages": 611,
                "rating": 4.9,
                "description": "The big ideas behind reliable, scalable, and maintainable systems."
            }
        }
    )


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
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("isbn")
    @classmethod
    def validate_optional_isbn(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_and_validate_isbn(value)


class BookResponse(BookBase):
    id: int = Field(description="Auto-assigned unique book ID")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class BookListResponse(BaseModel):
    items: list[BookResponse]
    total: int
    skip: int
    limit: int


class ErrorMessage(BaseModel):
    detail: str
