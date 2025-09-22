from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base class for ORM models."""

    pass


# Import models so that metadata is populated when Base.metadata is accessed
from app import models  # noqa: E402,F401  # isort:skip
