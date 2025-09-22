# 快速开始（Spec 001 — Quickstart）

## 1. 准备

- 阅读 `specs/001-inspiration-notes/spec.md` 与 `plan.md`
- 确认 `contracts/api-spec.json` 契约

## 2. 后端（开发环境）

```bash
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## 3. 小程序

- 安装 HBuilderX / 微信开发者工具
- 创建 uni-app 项目，配置后端 Base URL 与接口约定

## 4. Obsidian 插件

```bash
git clone https://github.com/obsidianmd/obsidian-sample-plugin.git
cd obsidian-sample-plugin
npm install
npm run dev
```

## 5. 验收

- 按 `spec.md` 的“验收清单”逐条验证
- 端到端：离线创建 → 联网同步 → 冲突回放 → 删除传播 → 插件写入

参考: [GitHub Spec Kit — Spec-Driven Development](https://github.com/github/spec-kit/blob/main/spec-driven.md)
