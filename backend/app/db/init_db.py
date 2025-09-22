import asyncio

from sqlalchemy.ext.asyncio import AsyncEngine

from app.db import base  # noqa: F401  # Import models for metadata discovery
from app.db.session import engine


async def init_models(async_engine: AsyncEngine | None = None) -> None:
    """Create database tables based on ORM metadata."""

    current_engine = async_engine or engine
    async with current_engine.begin() as conn:
        await conn.run_sync(base.Base.metadata.create_all)


def init_db() -> None:
    """Synchronously initialize the database (entrypoint for CLI usage)."""

    asyncio.run(init_models())


if __name__ == "__main__":  # pragma: no cover
    init_db()
