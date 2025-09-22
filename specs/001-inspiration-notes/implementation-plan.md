# 实施方案（迭代 001）

## 范围
- 基于 `spec.md` 阶段 A 要求，完成本地开发用 FastAPI 后端骨架。
- 覆盖 `tasks.md` 中任务 1、2 的核心交付物，并为任务 4 的 Notes/Tags API 奠定基础。

## 目标
1. 初始化 FastAPI 应用，提供统一的中间件（CORS、日志、异常处理与统一错误响应）。
2. 定义 SQLAlchemy 2.0 风格的数据模型 `User`、`Note`、`Tag`、`NoteTagMap`，并配置数据库会话管理。
3. 提供基础的数据库初始化命令，便于开发环境快速起步。

## 非目标
- 微信登录、JWT 或 API Key 认证（对应任务 3）。
- Notes/Tags API 的完整实现（任务 4）。
- 同步、幂等、ETag 等高级能力（任务 5 之后）。

## 技术决策
- Python 3.11 + FastAPI + SQLAlchemy 2.0 ORM。
- SQLite 作为默认开发数据库，使用 `sqlmodel`-style Declarative（`Mapped` 字段类型）。
- 采用 `pydantic-settings` 管理配置，后续可扩展至 `.env` 与其他数据库。

## 工作分解
1. **项目结构**：创建 `backend/` 目录，划分 `app/main.py`、`app/core/`、`app/db/`、`app/models/`。
2. **配置与依赖**：实现 `Settings`、CORS 与日志配置，统一异常模型。
3. **数据库层**：实现 `SessionLocal`、基础 Base 类、`get_db` 依赖以及 `init_db` 脚本。
4. **数据模型**：按照 `data-model.md` 定义 ORM 模型与约束。
5. **应用入口**：在 `main.py` 中挂载健康检查路由与启动时自动建表逻辑。
6. **开发文档**：在 `docs/` 新增快速启动指引，帮助团队执行 `uvicorn app.main:app --reload`。

## 交付与验证
- 单元测试暂缺，使用 `pytest` 验证占位（无测试应快速通过）。
- 运行 `uvicorn app.main:app --reload` 应能启动服务并自动创建 SQLite 表。
