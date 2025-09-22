# 实施方案（迭代 003 — Obsidian 插件基础能力）

## 范围
- 依据 `spec.md` 阶段 C 起始要求，交付 Obsidian 插件的最小可用版本，覆盖配置管理与增量拉取骨架。
- 对应 `tasks.md` 中任务 12（设置面板）与任务 13（增量拉取/写入策略）的第一阶段能力。

## 目标
1. 搭建 `frontend/obsidian-plugin` 项目结构，引入 TypeScript、esbuild 与 Obsidian 插件清单等基础文件，可通过 `npm run build` 产出发布包。
2. 实现插件设置数据模型与设置面板，支持配置 API 地址、API Key、同步频率、同步目录与文件命名策略，并提供连接测试与最后同步状态展示。
3. 实现增量同步骨架：调用 `GET /api/v1/external/notes`，处理 `next_cursor`，将笔记写入 Vault 中的 Markdown 文件，并正确标注 Frontmatter 与删除状态。
4. 支持手动触发与定时触发同步，包含失败重试提示、去重（基于笔记 `id` 索引）与基础错误处理。
5. 编写插件快速启动说明，指导开发者安装依赖、调试与发布。

## 非目标
- 不实现完整的错误重试策略（指数退避）或速率限制处理逻辑，仅给出占位提示。
- 不实现多种文件模板的完全自定义，只提供“单条=单文件”与“按日分文件”两种策略的默认模板。
- 不处理后端认证以外的高级安全策略（如 API Key 轮换、证书校验）。

## 技术决策
- 依托官方 `obsidian-sample-plugin` 的构建栈：TypeScript + esbuild + `obsidian` 类型定义。
- 使用 Obsidian 提供的 `requestUrl` 以兼容桌面端环境中的网络请求能力。
- 插件数据持久化通过 `this.loadData()/this.saveData()`，记录 `nextCursor`、`lastSyncAt` 与笔记文件索引。
- Markdown 写入遵循 Frontmatter 模板，文件命名采用 slug 化并落在配置目录下。

## 工作分解
1. **项目初始化**：创建插件目录结构及 `package.json`、`tsconfig.json`、`esbuild.config.mjs`、`manifest.json`、`versions.json`、`.npmrc`（必要时）等文件，提供 `npm run dev/build` 脚本。
2. **类型与状态**：定义设置与持久化数据接口，包含同步配置、游标、文件索引与状态标志。
3. **插件主类**：在 `src/main.ts` 中实现插件生命周期、命令、自动同步调度、核心同步逻辑与 Markdown 写入工具函数。
4. **设置面板**：实现 `PluginSettingTab` 子类，提供输入框/选择器、连接测试按钮、最后同步信息展示与保存逻辑。
5. **文档**：撰写 `docs/obsidian-plugin-quickstart.md`，覆盖依赖安装、开发调试、配置说明与常见问题。

## 交付与验证
- 在具备依赖的环境中执行 `npm install && npm run build` 应成功生成 `main.js`、`manifest.json`、`styles.css`（若有）等构建产物。
- 在 Obsidian 调试模式下载入插件，配置有效的 API 地址/API Key 后可手动触发同步并在 Vault 中生成 Markdown 文件（测试环境可使用模拟 API 响应）。
