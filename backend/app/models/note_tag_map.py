from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:  # pragma: no cover - type checking only
    from app.models.note import Note
    from app.models.tag import Tag


class NoteTagMap(Base):
    __tablename__ = "note_tag_map"
    __table_args__ = (UniqueConstraint("note_id", "tag_id", name="uq_note_tag"),)

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    note_id: Mapped[str] = mapped_column(ForeignKey("notes.id"), index=True)
    tag_id: Mapped[int] = mapped_column(ForeignKey("tags.id"), index=True)

    note: Mapped["Note"] = relationship(back_populates="tags")
    tag: Mapped["Tag"] = relationship(back_populates="notes")
