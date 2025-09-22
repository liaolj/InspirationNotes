# 灵感笔记系统 SPEC（Spec 001）

版本: 0.1 Draft  
状态: 草案  
文档归属: specs/001-inspiration-notes/spec.md  
参考: [GitHub Spec Kit — Spec-Driven Development](https://github.com/github/spec-kit/blob/main/spec-driven.md)

## 背景与目标

本项目提供跨端的灵感记录与长期管理能力，覆盖微信小程序（uni-app）、后端 API（FastAPI）、Obsidian 同步插件三端，支持离线优先与稳健的同步协议。  
目标：
- 快速捕捉灵感：语音/文本输入、低门槛编辑
- 稳健同步：离线可用，联网自动同步，幂等与并发控制
- 长期沉淀：将数据写入本地 Markdown（Obsidian），支持增量与删除传播

非目标：
- 社交分享、协作编辑、评论系统
- 富文本编辑器与图片/附件管理（后续规划）

## 用户画像与关键场景

- 用户画像：知识工作者、学生、创作者，频繁在移动端记录灵感，桌面端整理归档。
- 场景：
  - 弱网/地铁/飞行模式下记录 → 本地持久化 → 联网后自动同步
  - 多标签分类与搜索 → 快速检索过往灵感
  - 桌面 Obsidian 中定时增量拉取 → 以 Markdown 文件组织与创作

## 范围

- 微信小程序（uni-app）：语音/文本记录、标签、搜索、离线、本地出站队列、同步状态
- 后端 API（FastAPI）：认证、Notes/Tags CRUD、增量同步、并发与幂等、内容安全、速率限制
- Obsidian 插件（TypeScript）：只读增量拉取、Markdown 写入策略（单条=单文件/按日分文件）、删除传播

## 业务规则与约束

- 标识与版本：`id: uuid`，`version: int`，`ETag: W/"vN"`
- 删除传播：`deleted_at: datetime|null`（墓碑参与同步）
- 增量游标：`sync_cursor` 基于 `(user_id, updated_at, id)` 排序生成
- 幂等：写请求建议携带 `Idempotency-Key`
- 并发控制：更新/删除需 `If-Match: <ETag>`，不匹配返回 `409 CONFLICT`
- 冲突处理：默认 LWW；可选创建副本 `conflict_of: <id>`
- 内容安全：微信 `msgSecCheck`；违规内容拒绝存储/传播
- ASR：支持实时与非实时模式；单段≤60s；失败重试与降级（本地缓存稍后转写）

## 数据模型概览（详细见 data-model.md）

- `User(id, openid, api_key, created_at, updated_at, deleted_at)`
- `Note(id, user_id, title, content, version, created_at, updated_at, deleted_at)`
- `Tag(id, user_id, name, created_at, updated_at, deleted_at)`（唯一约束：`(user_id, name)`）
- `NoteTagMap(id, note_id, tag_id)`（唯一约束：`(note_id, tag_id)`）

## 接口契约概览（详细见 contracts/api-spec.json 与 docs/API.md）

- 认证：`POST /api/v1/auth/wechat-login`
- Notes：`GET/POST/PATCH/DELETE /api/v1/notes[/{id}]`
- Tags：`GET/POST /api/v1/tags`
- 同步：`GET /api/v1/sync`（小程序端）、`GET /api/v1/external/notes`（插件端，API Key）

## 成功指标（度量）

- 小程序交互 P95 < 2s；API 响应 P95 < 1s；端到端同步 < 30s
- 同步错误率 < 0.5%；冲突率可观测并可回溯
- 数据完整性：离线→在线切换不丢数据；重复提交不产生重复记录

## 非功能需求

- 安全与合规：HTTPS + HSTS；严格 CORS；速率限制；日志脱敏；用户数据导出与删除
- 可观测性：结构化日志（贯穿 requestId）、指标（QPS/错误率/延迟/队列积压）、分布式追踪
- 运维：数据库迁移（Alembic）、每日备份与恢复演练

## 验收清单（Review & Acceptance Checklist）

- [ ] 离线创建/编辑在恢复联网后自动同步成功（含重试与指数退避）
- [ ] 写请求具备幂等性（Idempotency-Key 重放返回一致）
- [ ] 并发控制通过 ETag 严格校验（409 冲突可复现与回溯）
- [ ] 删除以墓碑参与增量同步，插件侧正确归档/标记删除
- [ ] Obsidian 写入去重正确（Frontmatter 中 `id` 唯一）
- [ ] API 具备统一错误模型、游标分页与速率限制
- [ ] ASR 失败具备降级策略，不阻塞输入

## 风险与缓解

- 实时 ASR 供应商稳定性 → 选择可替换实现，隔离于接口层，支持切换
- 同步冲突复杂度 → 默认 LWW + 可选副本；提供后台审计日志与回溯工具
- 小程序本地存储容量限制 → 控制单条大小与保留策略，定期清理

## 开放问题

- 标签层级/颜色等高级特性是否纳入？（后续版本）
- 是否允许附件/图片？（后续版本）

## 里程碑（概览）

1) 后端服务：框架、模型、CRUD、认证、同步与限流、部署  
2) 小程序：记录/管理/语音识别/离线与同步、搜索与标签  
3) 插件：配置与只读同步、Markdown 写入策略、删除传播  
4) 端到端测试与性能优化、文档完善

## 参考资料

- PRD：`docs/PRD.md`  
- 架构：`docs/Architecture.md`  
- API：`docs/API.md`  
- Spec-Driven Development 方法论与目录结构建议：`github/spec-kit`（见上文链接）


