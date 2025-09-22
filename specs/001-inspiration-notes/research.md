# 研究与决策记录（Spec 001 — Research）

参考: [GitHub Spec Kit — Spec-Driven Development](https://github.com/github/spec-kit/blob/main/spec-driven.md)

## 需要明确的问题

- ASR 供应商与模式选择（实时/非实时、中文断句与标点）
- 小程序端音频直传方案（预签名 URL、对象存储、回调/轮询）
- `sync_cursor` 的实现细节（不可解释令牌的编码与排序容错）
- 速率限制阈值与分级策略（用户级、IP 级、全局级）
- Obsidian 写入两种策略的默认值与切换成本
- API Key 旋转与吊销流程、审计字段（最后使用时间）

## 决策草案（待验证）

- ASR：首选腾讯云/阿里云之一，抽象统一接口并可替换
- 直传：本地缓存→后端颁发预签名→客户端 Put→后端异步转写
- 游标：基于 `(user_id, updated_at, id)` 的稳定有序集合编码为 opaque token
- 限流：全局令牌桶 + 用户级配额，返回 429 + Retry-After
- 插件默认：单条=单文件；可切换“按日分文件”模式

## 参考与链接

- `docs/Architecture.md`、`docs/API.md`
- `github/spec-kit` 的工作流与模板
