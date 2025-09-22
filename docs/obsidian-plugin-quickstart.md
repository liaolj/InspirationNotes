# Obsidian 插件快速启动指南

本指南帮助你在本地调试与构建 Inspiration Notes 的 Obsidian 同步插件。

## 1. 环境准备

- Node.js 18 或以上版本
- npm（或兼容的包管理器）
- 已安装 Obsidian 客户端并启用「社区插件」调试模式

## 2. 安装依赖

```bash
cd frontend/obsidian-plugin
npm install
```

> **提示**：如需使用国内镜像，可在当前目录创建 `.npmrc` 指定自定义 registry。

## 3. 开发调试

1. 执行实时构建：
   ```bash
   npm run dev
   ```
2. 在 Obsidian 设置 → 社区插件 → 本地插件，选择当前目录（包含 `manifest.json` 与编译后的 `main.js`）。
3. 启用插件后进入设置面板，配置以下选项：
   - **API base URL**：后端服务地址，例如 `http://127.0.0.1:8000`
   - **API key**：调用 `GET /api/v1/external/notes` 的只读密钥
   - **Sync folder**：同步文件存放目录（默认 `Inspiration Notes`）
   - **File strategy**：`Single note per file` 或 `Daily file (YYYY-MM-DD.md)`
   - **Sync interval**：选择自动同步频率，或保持 `Manual only`
4. 点击 “Test connection” 验证配置，随后可通过命令面板或侧栏按钮手动触发同步。

## 4. 构建发布包

```bash
npm run build
```

构建完成后会生成发布所需的 `main.js`、`manifest.json`、`versions.json` 等文件，可直接打包并上传至 Obsidian 社区插件或手动分发。

## 5. 常见问题

- **依赖安装失败**：请检查 Node.js 版本是否满足要求，必要时配置 npm 镜像或使用 `pnpm`/`yarn`。
- **无法连接后端**：确认 API 地址与密钥正确，且后端开放了 `GET /api/v1/external/notes` 接口。
- **文件路径不存在**：插件会自动创建缺失的文件夹；如果目标路径受 Obsidian 限制，请确保 Vault 中没有同名文件。
- **删除标记未同步**：当后端返回 `deleted_at` 字段时，插件会在对应 Markdown 中标注 `deleted: true` 与删除时间，便于后续清理。

如需进一步定制（例如模板扩展、复杂的重试策略），请参考 `frontend/obsidian-plugin/src/main.ts` 中的实现并根据项目需求调整。
