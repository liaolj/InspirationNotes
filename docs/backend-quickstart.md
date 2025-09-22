# 后端快速启动

按照 `specs/001-inspiration-notes/spec.md` 的阶段 A 规划，本节说明如何在本地启动 FastAPI 开发环境。

## 1. 准备环境

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows 使用 .venv\\Scripts\\activate
pip install -r requirements.txt
```

## 2. 初始化数据库

开发环境默认使用 SQLite（`inspiration_notes.db`）。首次运行前可手动初始化：

```bash
python -m app.db.init_db
```

该命令会根据 ORM 模型创建 `users`、`notes`、`tags`、`note_tag_map` 表。

## 3. 启动服务

```bash
uvicorn app.main:app --reload
```

应用启动后将自动创建数据表，并暴露健康检查接口：

- `GET http://127.0.0.1:8000/health` → `{ "status": "ok" }`

## 4. 下一步

- 在 `app/api/` 目录实现 Notes/Tags 等业务路由
- 引入认证、ETag、幂等处理等高级能力
- 根据 `tasks.md` 拓展单元测试与集成测试
