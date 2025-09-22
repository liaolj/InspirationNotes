# 灵感笔记系统需求规格文档（技术栈版）

## 1. 项目概述

本项目旨在开发一个跨平台的灵感记录系统，包含微信小程序客户端、服务端API和Obsidian同步插件三个核心组件，为用户提供便捷的灵感记录和管理服务。

**技术栈选型：**
- **前端小程序**：uni-app通用框架
- **后端服务程序**：Python语言
- **Obsidian插件**：基于 [obsidian-sample-plugin](https://github.com/obsidianmd/obsidian-sample-plugin) 模板开发

---

## 2. 微信小程序端需求

### 2.1 功能需求

#### 2.1.1 灵感记录功能
- **语音输入**
  - 支持中文语音转文字
  - 实时语音转换显示
  - 语音输入完成后可编辑修正
- **文本输入**
  - 支持手动文本输入
  - 简单文本格式，无富文本需求

#### 2.1.2 笔记管理功能
- **笔记创建**
  - 每条灵感创建独立笔记记录
  - 必填字段：内容
  - 可选字段：标题、标签
  - 自动字段：创建时间、修改时间
- **标签系统**
  - 用户可自由创建标签
  - 每条笔记支持多个标签
  - 标签可重复使用和管理

#### 2.1.3 笔记浏览功能
- **时间线视图**
  - 按创建时间倒序显示所有笔记
  - 显示笔记标题、部分内容预览、标签、时间
- **分类视图**
  - 按标签分组显示笔记
  - 支持多标签筛选
- **搜索功能**
  - 支持关键词模糊搜索
  - 搜索范围：笔记标题、内容、标签
  - 实时搜索结果展示

#### 2.1.4 离线功能
- **本地存储**
  - 网络异常时可正常创建和编辑笔记
  - 本地数据持久化存储
- **同步功能**
  - 网络恢复后自动同步本地数据
  - 显示同步状态和进度

### 2.2 技术需求
- **开发框架**：uni-app
- **目标平台**：微信小程序
- **开发语言**：Vue.js + TypeScript/JavaScript
- **本地存储**：uni.setStorageSync() / uni.getStorageSync()
- **网络请求**：uni.request()
- **语音功能**：uni.getRecorderManager() + 第三方语音识别API
- **构建工具**：HBuilderX 或 Vue CLI

### 2.3 uni-app特定功能
```javascript
// 语音录制
const recorderManager = uni.getRecorderManager();

// 本地存储
uni.setStorageSync('notes', notesData);

// 网络请求
uni.request({
  url: 'https://api.example.com/notes',
  method: 'POST',
  data: noteData
});
```

### 2.4 接口需求
- 用户认证接口
- 笔记CRUD操作接口
- 标签管理接口
- 数据同步接口

### 2.5 语音识别与音频处理
- 厂商与模式：明确选型（如科大讯飞/腾讯云/阿里云），支持流式（实时字幕）与非流式（录音上传后转写）两种模式
- 断句与标点：开启中文标点、断句优化；长音频按段（如≤60s）自动切分并合并结果
- 限制与降级：超时/失败自动重试，重试失败降级为本地录音缓存并稍后转写，保证输入不中断
- 上传与安全：音频先写入本地缓存，服务端返回预签名 URL 直传对象存储；全程 HTTPS 传输；服务器端存储加密
- 隐私与保留：是否保留原始音频可配置；可设置保留期（如 30 天）与一键删除；转写文本与音频遵循用户删除权
- 内容安全：转写文本通过微信内容安全（msgSecCheck）审查，不合规内容拦截并提示用户

---

## 3. 服务端后端程序需求

### 3.1 功能需求

#### 3.1.1 用户管理
- **用户注册/登录**
  - 支持微信小程序授权登录
  - 用户身份验证和授权
- **API密钥管理**
  - 为每个用户生成唯一API密钥
  - 支持API密钥的重置和管理

#### 3.1.2 数据存储
- **笔记数据管理**
  - 存储笔记的完整信息（标题、内容、标签、时间戳）
  - 支持笔记的增删改查操作
- **标签数据管理**
  - 存储用户的标签信息
  - 标签与笔记的关联关系管理

#### 3.1.3 数据同步
- **小程序数据同步**
  - 接收小程序端的数据同步请求
  - 处理数据冲突（创建副本）
  - 支持增量同步和全量同步
- **API接口服务**
  - 为Obsidian插件提供数据查询接口
  - 支持按时间范围、标签等条件查询

### 3.2 技术需求
- **开发语言**：Python 3.11+
- **Web框架**：推荐 FastAPI（或 Flask）
- **数据库**：SQLite（开发） / PostgreSQL（生产）
- **ORM**：SQLAlchemy
- **认证**：JWT Token
- **API文档**：Swagger/OpenAPI（FastAPI自带）
- **部署**：Docker + Uvicorn/Gunicorn

### 3.3 Python技术栈建议
```python
# 推荐的Python依赖（生产建议）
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

### 3.4 数据库模型设计
```python
# 使用 SQLAlchemy 2.0 风格的模型设计（关键字段：uuid/version/软删）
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

字段与约束建议：
- 标题（≤200）、内容（≤10,000）、标签名（≤32）；每条笔记标签数≤10
- 关键索引：`(user_id, updated_at DESC)`、`(user_id, created_at DESC)`、标签唯一 `(user_id, name)`

### 3.5 接口设计（/api/v1，统一错误模型、分页与并发控制）

通用约定：
- 所有时间为 ISO8601 UTC，示例：`2025-01-01T12:00:00Z`
- 游标分页：`?cursor=...&limit=50`，返回 `next_cursor`
- 幂等：写请求建议携带 `Idempotency-Key`
- 并发控制：更新/删除请求需携带 `If-Match: <ETag>`，响应提供 `ETag`
- 错误响应统一：
```json
{ "success": false, "error": { "code": "CONFLICT", "message": "Version mismatch" }, "requestId": "req_..." }
```

#### 3.5.1 小程序端接口
```
POST /api/v1/auth/wechat-login      # 通过 code2session 登录
GET  /api/v1/notes                  # 列表：支持 q、tag、cursor、limit、sort
GET  /api/v1/notes/{id}             # 详情
POST /api/v1/notes                  # 创建（支持 client_temp_id，返回 id/version/etag）
PATCH /api/v1/notes/{id}            # 部分更新（If-Match 必填）
DELETE /api/v1/notes/{id}           # 软删（If-Match 必填，返回 tombstone）
GET  /api/v1/tags                   # 标签列表
POST /api/v1/tags                   # 新建标签
GET  /api/v1/sync                   # 增量拉取：?cursor=...&limit=...
```

请求/响应示例：
```http
POST /api/v1/notes
Headers: Idempotency-Key: 0f3c...  Content-Type: application/json
Body: { "client_temp_id":"temp-123", "title":"...", "content":"...", "tags":["学习"] }
201 { "id":"uuid", "version":1, "etag":"W/\"v1\"", "updated_at":"2025-01-01T12:00:00Z" }

PATCH /api/v1/notes/{id}
Headers: If-Match: W/"v1"
Body: { "title":"新标题" }
200 { "id":"uuid", "version":2, "etag":"W/\"v2\"", "updated_at":"2025-01-01T12:10:00Z" }
```

#### 3.5.2 Obsidian 插件接口（API Key 认证，最小权限）
```
GET  /api/v1/external/notes        # 增量获取：?cursor=...&limit=...
```
返回：
```json
{
  "items": [
    { "id":"uuid", "title":"...", "content":"...", "tags":["工作"], "created_at":"...", "updated_at":"...", "deleted_at": null }
  ],
  "next_cursor": "eyJvZmYiOiIyMDI1..."
}
```

---

## 4. Obsidian插件程序需求

### 4.1 功能需求

#### 4.1.1 配置管理
- **连接配置**
  - 服务器IP地址配置
  - API密钥配置
  - 连接测试功能
- **同步配置**
  - 同步频率设置（手动、每5分钟、每小时、每天等）
  - 本地文件路径配置
  - 文件命名/模板：支持“单条=单文件”或“按日分文件（YYYY-MM-DD.md）”

#### 4.1.2 数据同步
- **增量同步**
  - 通过 `GET /api/v1/external/notes?cursor=...&limit=...` 增量拉取
  - 记录 `next_cursor`，失败可重试
- **文件写入策略**（推荐）
  - 支持两种模式：
    1) 单条笔记 = 单文件（避免单文件变大）
    2) 按日分文件（`YYYY-MM-DD.md`）
  - 去重依据：Frontmatter 中的全局 `id`
  - 删除处理：将对应文件移动至回收区或在文件头标注 `deleted: true`

#### 4.1.3 格式转换
- **Frontmatter 模板（单文件示例）**
```markdown
---
id: 8f3e...
title: 灵感标题
tags: [工作, 学习]
created: 2024-01-16T12:30:00Z
updated: 2024-01-16T12:35:00Z
deleted: false
---
正文内容...
```

### 4.2 技术需求
- **基础模板**：[obsidian-sample-plugin](https://github.com/obsidianmd/obsidian-sample-plugin)
- **开发语言**：TypeScript
- **构建工具**：esbuild（模板自带）
- **开发环境**：Node.js 18+
- **依赖管理**：npm/yarn

### 4.3 基于sample-plugin的开发配置
```json
// package.json 主要依赖
{
  "devDependencies": {
    "@types/node": "^18",
    "@typescript-eslint/eslint-plugin": "5.29.0",
    "@typescript-eslint/parser": "5.29.0",
    "builtin-modules": "3.3.0",
    "esbuild": "0.17.3",
    "obsidian": "latest",
    "tslib": "2.4.0",
    "typescript": "^5.3.3"
  }
}
```

### 4.4 插件核心代码结构
```typescript
// main.ts 基础结构（基于sample plugin）
import { App, Plugin, PluginSettingTab, Setting, Notice } from 'obsidian';

interface InspirationSyncSettings {
    serverIP: string;
    apiKey: string;
    syncFrequency: string;
    fileName: string;
}

export default class InspirationSyncPlugin extends Plugin {
    settings: InspirationSyncSettings;

    async onload() {
        await this.loadSettings();
        
        // 添加设置面板
        this.addSettingTab(new InspirationSettingTab(this.app, this));
        
        // 添加命令
        this.addCommand({
            id: 'sync-inspiration-notes',
            name: 'Sync Inspiration Notes',
            callback: () => this.syncNotes()
        });
        
        // 定时同步
        this.setupAutoSync();
    }
}
```

### 4.5 开发流程
1. 克隆 sample-plugin 模板
2. 修改 `manifest.json` 中的插件信息
3. 在 `main.ts` 中实现核心功能
4. 使用 `npm run dev` 进行开发调试
5. 使用 `npm run build` 构建发布版本

### 4.6 用户界面需求
- **设置界面**
  - 服务器配置表单
  - 同步频率选择
  - 文件路径选择
- **同步状态显示**
  - 显示最后同步时间
  - 显示同步状态（成功/失败/进行中）
  - 手动同步按钮

---

## 5. 技术栈集成方案

### 5.1 开发工具链
- **前端**：HBuilderX + uni-app开发者工具
- **后端**：PyCharm/VSCode + Python虚拟环境
- **插件**：VSCode + TypeScript + Obsidian开发环境
- **版本控制**：Git + GitHub/GitLab

### 5.2 部署方案
- **小程序**：微信开发者工具 → 微信小程序平台
- **后端**：Docker容器 → 云服务器（阿里云/腾讯云）
- **插件**：GitHub Releases → Obsidian社区插件商店

### 5.3 开发环境配置
```bash
# 后端Python环境
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# 前端uni-app环境
npm install -g @vue/cli
vue create -p dcloudio/uni-preset-vue my-project

# Obsidian插件环境
git clone https://github.com/obsidianmd/obsidian-sample-plugin.git
cd obsidian-sample-plugin
npm install
npm run dev
```

---

## 6. 同步协议（增量游标、幂等、冲突与删除传播）

### 6.1 标识与版本
- 全局 `id: uuid`（客户端可用 `client_temp_id` 先占位，服务端回填并返回映射）
- 版本：`version: int` 与 `ETag`（示例：`W/"v2"`）
- 删除：`deleted_at: datetime | null`（墓碑保留一段时间用于传播）

### 6.2 增量游标
- `sync_cursor` 为服务端生成的不可解释令牌，基于 `(user_id, updated_at, id)` 排序
- 拉取：`GET /api/v1/sync?cursor=...&limit=...` 返回 `items` 与 `next_cursor`

### 6.3 幂等与重试
- 客户端写请求携带 `Idempotency-Key`；网络抖动或重试不会产生重复数据
- 服务端返回同一响应语义（201/200），超时场景可安全重放

### 6.4 并发控制与冲突
- 更新/删除必须携带 `If-Match: <ETag>`；版本不匹配返回 `409 CONFLICT`
- 冲突响应包含：服务端版本、客户端提交版本，默认以服务端为准（LWW）
- 可选策略：创建副本并标注 `conflict_of: <id>`，供人工合并

### 6.5 离线出站队列
- 客户端维护 outbox，按顺序批量提交，失败采用指数退避
- 支持部分成功与失败重试，不阻塞本地编辑

### 6.6 删除传播
- 删除采用软删（设置 `deleted_at`）并参与增量同步
- Obsidian 端接收删除后执行对应文件归档/移动至回收区（不强制物理删除）

---

## 7. 系统集成需求

### 7.1 数据流
1. 用户在小程序端创建灵感笔记
2. 数据同步到服务端
3. Obsidian插件定期从服务端获取新数据
4. 插件将数据格式化后写入本地Markdown文件

### 7.2 安全需求
- API密钥认证（插件侧只读最小权限，支持旋转与吊销）
- 微信小程序登录（code2session 服务端校验），服务端签发短期 Access JWT + Refresh JWT
- 全站 HTTPS 与 HSTS，严格的 CORS 策略
- 速率限制与防刷：超限返回 429 并携带 Retry-After
- 输入校验与长度限制：标题≤200、内容≤10k、标签名≤32、每条≤10 标签
- 内容安全审核：微信 msgSecCheck；命中策略的请求予以拦截并提示
- 数据导出/删除能力：用户可导出全部数据并请求彻底删除（含音频）

### 7.3 性能需求
- 小程序响应时间 < 2秒
- 服务端API响应时间 < 1秒
- 支持并发用户数 ≥ 100
- 数据同步延迟 < 30秒

### 7.4 运维与可观测性
- 结构化日志（请求ID 贯穿）、指标（QPS/错误率/延迟/队列积压）、分布式追踪
- 告警阈值：错误率、P95 延迟、同步积压、磁盘/CPU/内存水位
- 数据库迁移使用 Alembic；每日自动备份并定期恢复演练

### 7.5 合规与数据管理
- 隐私政策与用户协议覆盖收集、用途、保留期与删除机制
- 加密：传输层 TLS，静态数据（音频/敏感字段）加密存储
- 密钥管理：环境变量+密管服务，禁止密钥写入代码与日志

### 7.6 测试与验收
- 端到端用例：离线创建→同步→冲突→删除传播→插件写入
- 弱网/断网回放与冲突回放用例
- 压力与容量：100 并发、10w 笔记数据规模的查询与同步

---

## 7. 开发阶段规划

### 7.1 第一阶段：后端服务开发
- 搭建Python FastAPI框架
- 设计数据库模型
- 实现用户认证和笔记CRUD接口
- 部署测试环境

### 7.2 第二阶段：小程序开发
- 搭建uni-app项目结构
- 实现笔记录入和管理功能
- 集成语音识别功能
- 对接后端API

### 7.3 第三阶段：Obsidian插件开发
- 基于sample-plugin创建插件项目
- 实现配置管理和同步功能
- 测试与Obsidian的集成
- 发布插件

### 7.4 第四阶段：整体测试和优化
- 端到端测试
- 性能优化
- 用户体验优化
- 文档完善

---

## 8. 项目交付物

### 8.1 代码交付物
- uni-app小程序源码及构建文件
- Python后端服务源码及部署脚本
- Obsidian插件源码及发布包

### 8.2 文档交付物
- 用户使用手册
- 开发部署文档
- API接口文档
- 数据库设计文档

### 8.3 部署交付物
- 小程序发布包
- 后端服务Docker镜像
- Obsidian插件发布包
