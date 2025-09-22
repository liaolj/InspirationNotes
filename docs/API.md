# 灵感笔记系统 API 接口文档（v1）

## 1. 概览

- Base URL：`/api/v1`
- 格式：`application/json; charset=utf-8`
- 时间：ISO8601 UTC（示例：`2025-01-01T12:00:00Z`）
- 分页：游标 `?cursor=...&limit=50`，返回 `next_cursor`
- 幂等：写请求建议携带 `Idempotency-Key`
- 并发控制：更新/删除需 `If-Match: <ETag>`；响应提供 `ETag`

统一错误模型：
```json
{ "success": false, "error": { "code": "CONFLICT", "message": "Version mismatch" }, "requestId": "req_..." }
```

## 2. 认证

### 2.1 微信登录
```
POST /api/v1/auth/wechat-login
Body: { "code": "wx_code" }
200 { "access_token": "...", "refresh_token": "..." }
```

### 2.2 插件 API Key
- 通过 `Authorization: ApiKey <key>` 访问只读接口

## 3. 笔记 Notes

### 3.1 列表
```
GET /api/v1/notes?q=...&tag=...&cursor=...&limit=50&sort=-created_at
200 { "items": [...], "next_cursor": "..." }
```

### 3.2 详情
```
GET /api/v1/notes/{id}
200 { "id":"uuid", "title":"...", "content":"...", "tags":["..."], "created_at":"...", "updated_at":"...", "deleted_at": null }
```

### 3.3 创建（幂等）
```http
POST /api/v1/notes
Headers: Idempotency-Key: 0f3c...  Content-Type: application/json
Body: { "client_temp_id":"temp-123", "title":"...", "content":"...", "tags":["学习"] }
201 { "id":"uuid", "version":1, "etag":"W/\"v1\"", "updated_at":"2025-01-01T12:00:00Z" }
```

### 3.4 更新（并发控制）
```http
PATCH /api/v1/notes/{id}
Headers: If-Match: W/"v1"
Body: { "title":"新标题" }
200 { "id":"uuid", "version":2, "etag":"W/\"v2\"", "updated_at":"2025-01-01T12:10:00Z" }
```

### 3.5 删除（软删）
```http
DELETE /api/v1/notes/{id}
Headers: If-Match: W/"v2"
200 { "id":"uuid", "deleted_at":"2025-01-01T12:20:00Z" }
```

## 4. 标签 Tags

```
GET  /api/v1/tags
POST /api/v1/tags   Body: { "name": "学习" }
```

## 5. 同步

### 5.1 小程序增量拉取
```
GET /api/v1/sync?cursor=...&limit=50
200 { "items": [...], "next_cursor": "..." }
```

### 5.2 插件只读接口
```
GET /api/v1/external/notes?cursor=...&limit=50   # 需 API Key
200 { "items": [...], "next_cursor": "..." }
```

## 6. 速率限制与重试

- 过载返回 429，并携带 `Retry-After`
- 客户端应采用指数退避重试策略


