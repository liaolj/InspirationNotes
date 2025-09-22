# 灵感笔记系统 数据库设计文档（微信端与后端）

## 1. 概述

- 开发：SQLite；生产：PostgreSQL
- 软删：`deleted_at` 墓碑；并发：`version` + `ETag`
- 迁移：Alembic；每日备份并定期恢复演练

## 2. 关系模型（后端）

```python
# SQLAlchemy 2.0 风格（关键字段：uuid/version/软删）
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
    # 采用字符串 UUID，便于客户端与服务端统一标识（SQLite 兼容）
    id = Column(String(36), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String(200), nullable=True)
    content = Column(Text, nullable=False)
    version = Column(Integer, nullable=False, default=1)  # 并发控制版本
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at = Column(DateTime, nullable=True)  # 软删（墓碑）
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

字段与约束：
- 标题≤200、内容≤10,000、标签名≤32；每条笔记标签数≤10
- 索引：`(user_id, updated_at desc)`、`(user_id, created_at desc)`、标签唯一 `(user_id, name)`

## 3. 小程序本地存储结构

### 3.1 关键键名
- `notes`: 本地笔记缓存
- `outbox`: 离线出站队列（待上传的变更）
- `last_sync_cursor`: 最近一次成功同步游标
- `last_sync_time`: 最近同步时间戳

### 3.2 数据结构示例
```json
{
  "notes": [
    {
      "id": "temp-123",
      "title": "...",
      "content": "...",
      "tags": ["工作"],
      "version": 1,
      "created_at": "2025-01-01T12:00:00Z",
      "updated_at": "2025-01-01T12:00:00Z",
      "deleted_at": null
    }
  ],
  "outbox": [
    {
      "op": "create|update|delete",
      "id": "temp-123",
      "payload": { "title": "...", "content": "...", "tags": ["..."] },
      "idempotency_key": "0f3c...",
      "created_at": "2025-01-01T12:00:01Z"
    }
  ],
  "last_sync_cursor": "eyJvZmYiOiIyMDI1...",
  "last_sync_time": "2025-01-01T12:05:00Z"
}
```

### 3.3 同步与删除
- 本地删除设置 `deleted_at` 并写入 `outbox`
- 拉取增量包含墓碑；本地据此归档或标记删除

## 4. 数据保留与安全
- 软删墓碑保留期（例如 30 天）后可物理清理
- 音频与敏感数据静态加密存储；日志不落地敏感数据

## 5. 迁移与备份
- 迁移：Alembic 版本化；每次发布前后执行升级/回滚脚本
- 备份：每日全量 + 按需增量；定期恢复演练
