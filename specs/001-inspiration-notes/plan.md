# 实施计划（Spec 001 — Plan）

参考: [GitHub Spec Kit — Spec-Driven Development](https://github.com/github/spec-kit/blob/main/spec-driven.md)

## 技术栈与原则

- 小程序：uni-app（Vue + TS），目标平台微信小程序，离线优先
- 后端：Python 3.11 + FastAPI + SQLAlchemy 2，SQLite（开发）/PostgreSQL（生产），Alembic 迁移
- 插件：TypeScript + Obsidian sample plugin
- 同步与一致性：游标增量、幂等（Idempotency-Key）、并发控制（ETag/If-Match）、软删墓碑
- 安全：HTTPS、严格 CORS、JWT（小程序）、API Key（插件，只读最小权限）、速率限制
- 可观测：结构化日志、指标与追踪

## 目录结构

- `specs/001-inspiration-notes/`：`spec.md`、`plan.md`、`tasks.md`、`data-model.md`、`research.md`、`quickstart.md`、`contracts/api-spec.json`
- `memory/`：`constitution.md`、`constitution_update_checklist.md`
- `templates/`：`spec-template.md`、`plan-template.md`、`tasks-template.md`

## 分阶段实施

### 阶段 A：后端基础（优先）
- 初始化 FastAPI 项目、配置依赖与基础中间件（CORS、日志、异常模型）
- 数据模型与迁移：User/Note/Tag/NoteTagMap，索引与约束
- 认证：微信 `code2session` 登录、JWT 签发与刷新
- Notes/Tags CRUD；统一错误模型；游标分页；ETag 生成与校验
- 同步接口：`GET /api/v1/sync`、`GET /api/v1/external/notes`（API Key）
- 速率限制与防刷；基础观测指标

### 阶段 B：小程序（uni-app）
- 本地存储模型与出站队列；弱网/离线切换与同步状态机
- 语音输入：实时/非实时（分段≤60s），失败重试与降级
- 记录与管理：创建/编辑/标注标签/搜索；时间线与标签视图
- 与后端联调：幂等与并发控制（If-Match）

### 阶段 C：Obsidian 插件
- 设置面板：服务器地址、API Key、频率、路径、命名/模板
- 增量拉取与去重；两种写入策略（单条/按日）；删除传播
- 错误提示与重试；最近同步时间

### 阶段 D：端到端与优化
- 弱网/断网回放与冲突回放用例
- 压测（≥100 并发、10w 笔记规模）与指标基线
- 文档与运维：备份/恢复、版本发布与回滚

## 构建与环境

- Python 依赖（建议）：见 `docs/Architecture.md`
- Node/TS：Node 18+；Obsidian sample plugin 脚手架
- 小程序：HBuilderX + uni-app
- 数据库：SQLite（开发）→ PostgreSQL（生产）

## 测试策略（TDD 与验收）

- 单元：模型与服务函数、ETag/版本生成、游标分页
- 集成：API 契约（OpenAPI）、认证、幂等、并发控制
- 端到端：离线→同步→冲突→删除传播→插件写入
- 验收：`spec.md` 的“验收清单”逐条验证

## 完成定义（DoD）

- 契约稳定（`contracts/api-spec.json`）与接口文档一致
- 关键用例端到端通过；主要指标达标
- 日志/指标/追踪可观测；回滚方案明确

## 里程碑与交付

- A：后端 Beta；B：小程序 Alpha；C：插件 Alpha；D：GA

## 参考

- `docs/PRD.md`、`docs/Architecture.md`、`docs/API.md`
- `github/spec-kit` 的 Spec-Driven 工作流与目录约定
