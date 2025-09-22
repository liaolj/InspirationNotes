# 微信小程序（uni-app）快速启动指南

本指南描述如何在本地运行 Inspiration Notes 微信小程序端项目，以及关键目录结构说明。

## 1. 先决条件

- Node.js ≥ 18（包含 npm）
- HBuilderX（可选，用于可视化调试）或安装 `@dcloudio/uni-cli` 命令行工具
- （可选）微信开发者工具，用于真机预览与调试

## 2. 安装依赖

```bash
cd frontend/miniapp
npm install
```

> 在离线或受限环境下，可预先下载依赖或使用公司内网私有源。

## 3. 开发与构建命令

- 启动微信小程序开发模式（需提前安装 `uni` CLI）：

  ```bash
  npm run dev:mp-weixin
  ```

- 打包微信小程序产物：

  ```bash
  npm run build:mp-weixin
  ```

- 代码风格检查：

  ```bash
  npm run lint
  ```

## 4. 目录结构概览

```
frontend/miniapp
├── manifest.json          # 平台配置（含小程序 appid、调试设置）
├── pages.json             # 页面路由与导航配置
├── uni.scss               # 全局样式与设计变量
├── src
│   ├── App.vue            # 小程序根组件，负责初始化 store 与同步调度
│   ├── main.ts            # 入口函数，创建 Vue + Pinia 实例
│   ├── components         # 复用组件（笔记卡片、同步提示等）
│   ├── config             # 运行时配置（后端地址、鉴权信息）
│   ├── composables        # 组合式工具（同步调度器等）
│   ├── pages              # 页面实现（时间线、笔记编辑）
│   ├── services           # API 客户端、本地存储、网络状态等服务
│   ├── stores             # Pinia 状态管理（笔记、出站队列）
│   ├── styles             # SASS/SCSS 变量与全局样式
│   ├── types              # TypeScript 类型定义
│   └── utils              # 通用工具（ID 生成等）
├── package.json           # npm 脚本与依赖声明
├── tsconfig.json          # TypeScript 编译配置
└── vite.config.ts         # Vite + uni-app 构建配置
```

## 5. 同步流程说明（占位）

当前迭代已实现：

- 本地笔记存储（`uni.setStorageSync`）
- 出站队列与同步调度骨架
- 与后端交互的 API 客户端占位（默认指向 `http://localhost:8000/api/v1`）

在接入真实后端之前，可使用以下方式验证离线能力：

1. 启动小程序后创建/编辑多条笔记，关闭网络或模拟弱网；
2. 查看列表中“待同步”标识；
3. 恢复网络后触发下拉刷新或等待同步调度器尝试推送（若后端未就绪会提示错误）。

## 6. 后续计划

- 接入微信登录态与后端认证流程；
- 完成同步接口联调与重试策略；
- 增强 UI（标签筛选、搜索、语音入口等）。
