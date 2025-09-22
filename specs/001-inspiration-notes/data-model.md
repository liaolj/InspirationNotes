# 数据模型（Spec 001 — Data Model）

本节定义核心实体、字段与约束，并给出示例模型（SQLAlchemy 2 风格）。详细 API 参见 `docs/API.md`。

## 实体与关系

- User
  - `id: int (pk)`
  - `openid: str(64) unique index not null`
  - `api_key: str(128) unique index null`
  - 审计：`created_at, updated_at, deleted_at`

- Note
  - `id: uuid (str(36)) pk`
  - `user_id: int fk(users.id) index not null`
  - `title: str(200) null`
  - `content: text not null`
  - `version: int not null default 1`
  - 审计：`created_at, updated_at, deleted_at`
  - 索引：`(user_id, updated_at)`

- Tag
  - `id: int (pk)`
  - `user_id: int fk(users.id) index not null`
  - `name: str(32) not null`
  - 审计：`created_at, updated_at, deleted_at`
  - 唯一约束：`(user_id, name)`

- NoteTagMap
  - `id: int (pk)`
  - `note_id: uuid fk(notes.id) index not null`
  - `tag_id: int fk(tags.id) index not null`
  - 唯一约束：`(note_id, tag_id)`

## 示例模型（Python/SQLAlchemy）

```python
from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint, func, Index
)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    openid = Column(String(64), unique=True, index=True, nullable=False)
    api_key = Column(String(128), unique=True, index=True, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at = Column(DateTime, nullable=True)

class Note(Base):
    __tablename__ = "notes"
    id = Column(String(36), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String(200), nullable=True)
    content = Column(Text, nullable=False)
    version = Column(Integer, nullable=False, default=1)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    __table_args__ = (
        Index("ix_notes_user_updated", "user_id", "updated_at"),
    )

class Tag(Base):
    __tablename__ = "tags"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    name = Column(String(32), nullable=False)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_user_tag_name"),
    )

class NoteTagMap(Base):
    __tablename__ = "note_tag_map"
    id = Column(Integer, primary_key=True)
    note_id = Column(String(36), ForeignKey("notes.id"), index=True, nullable=False)
    tag_id = Column(Integer, ForeignKey("tags.id"), index=True, nullable=False)
    __table_args__ = (
        UniqueConstraint("note_id", "tag_id", name="uq_note_tag"),
    )
```

## 约束与限制

- 标题≤200，内容≤10,000，标签名≤32；每条笔记标签数≤10
- 关键索引：`(user_id, updated_at desc)`、`(user_id, created_at desc)`、`(user_id, name)` 唯一
- 并发控制：Note `version` 与响应 `ETag` 一致；更新/删除需 `If-Match`
