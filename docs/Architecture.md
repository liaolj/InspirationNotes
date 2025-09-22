# 灵感笔记系统 架构文档

## 1. 架构总览

- 组件：微信小程序（uni-app）、后端 API（FastAPI）、Obsidian 插件（TypeScript）
- 目标：离线优先、多端同步、长期迭代与可观测性

## 2. 技术栈与依赖

- 语言/框架：Python 3.11+，FastAPI；SQLAlchemy 2；Pydantic 2
- 运行：Uvicorn/Gunicorn；容器化：Docker
- 依赖建议：
```python
fastapi>=0.115.0
sqlalchemy>=2.0.0
pydantic>=2.5.0
PyJWT>=2.8.0
httpx>=0.27.0
uvicorn[standard]>=0.30.0
alembic>=1.13.0
slowapi>=0.1.9
python-multipart>=0.0.6
```
- 插件：Node.js 18+；@types/node ^18，TypeScript ^5

## 3. 构建与部署

- 工具链：
  - 前端：HBuilderX + uni-app 开发者工具
  - 后端：VSCode/PyCharm + Python 虚拟环境
  - 插件：VSCode + TypeScript + Obsidian 开发环境
- 部署：
  - 小程序：微信开发者工具 → 平台
  - 后端：Docker 容器 → 云服务器（阿里云/腾讯云）
  - 插件：GitHub Releases → Obsidian 社区插件
- 开发环境（示例）：
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## 4. 同步协议（增量游标、幂等、冲突与删除）

- 标识与版本：id=uuid，version，ETag，deleted_at
- 增量游标：sync_cursor 基于 (user_id, updated_at, id)
- 幂等与重试：Idempotency-Key；超时可安全重放
- 并发控制：If-Match；冲突 409，默认 LWW，可创建副本 conflict_of
- 离线出站队列：本地 outbox 顺序提交，指数退避；部分成功可继续
- 删除传播：软删参与增量；插件侧归档或标记

## 5. 安全与认证

- 小程序登录：code2session 服务端校验；Access/Refresh JWT
- 插件 API Key：只读最小权限，支持旋转/吊销，记录最后使用时间
- 传输：HTTPS + HSTS；严格 CORS；输入校验与长度限制
- 速率限制：超限 429 + Retry-After
- 内容安全：微信 msgSecCheck
- 数据权利：导出/删除；日志脱敏

## 6. 性能目标

- 小程序响应 < 2s；API < 1s；并发 ≥100；同步端到端 < 30s

## 7. 可观测性与运维

- 结构化日志（贯穿 requestId）
- 指标：QPS、错误率、延迟、队列积压
- 追踪：分布式追踪接入
- 告警：错误率、P95 延迟、同步积压、资源水位
- 数据库：Alembic 迁移；备份与恢复演练

## 8. 合规与数据管理

- 隐私政策与用户协议覆盖收集、用途、保留、删除
- 加密：传输层 TLS；静态数据加密（音频/敏感字段）
- 密钥管理：环境变量/密管服务；禁止密钥入库/入日志

## 9. 测试与验收

- 端到端：离线→同步→冲突→删除传播→插件写入
- 弱网回放与冲突回放
- 压测：100 并发、10w 笔记数据规模

## 10. ASR 集成

- 模式：实时与非实时；中文标点/断句；分段（≤60s）
- 直传：本地缓存→预签名 URL 直传对象存储→回调/轮询
- 隐私：保留期可配（如 30 天）；用户删除权

## 11. 开发阶段与交付物

- 阶段：后端 → 小程序 → 插件 → 整体测试与优化
- 交付物：小程序构建包、后端镜像、插件发布包、代码与文档
