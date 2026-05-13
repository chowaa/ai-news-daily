# CLAUDE.md

## 项目概述
AI News Daily - 基于本地 Claude Code CLI（WebSearch）聚合开发者新闻的 Web 应用。
pnpm workspaces monorepo，三个包：`@ai-news/shared` / `@ai-news/server` / `@ai-news/client`。

## 开发命令
- `pnpm dev` — 同时启动前后端
- `pnpm dev:server` — 仅启动后端（:3001）
- `pnpm dev:client` — 仅启动前端（:5173）
- `pnpm typecheck` — 所有包类型检查
- `pnpm build` — 所有包构建

## 技术栈
- 后端：Express + TypeScript + tsx（端口 3001，Vite proxy /api → :3001）
- 前端：React 18 + TypeScript + Vite + Ant Design 5.x + Tailwind CSS 4 + react-router v6
- 数据库：MongoDB + Mongoose 9.x（存储新闻和生成状态）
- AI 生成：本地 Claude Code CLI（`claude` 命令，内置 WebSearch，通过 child_process 调用）
- 模型测试：DeepSeek API（OpenAI 兼容，openai SDK，仅用于 Settings 页测试连接）
- 包管理：pnpm workspaces

## 架构要点

### 数据流
1. 前端请求 → Vite proxy `/api` → Express server
2. Server 从 MongoDB 读取新闻（无缓存，数据库即真实状态）
3. 若无数据 → 前端调用 `POST /api/news/generate` 触发后台异步生成
4. 生成过程：Claude Code CLI 执行 WebSearch → 返回 JSON → 解析校验 → 写入 MongoDB → 更新 GenStatus
5. 前端轮询 `GET /api/news/generate-status` 直到 status=done → 重新 fetch 新闻
6. 前端 Context (useReducer) 管理状态 → 无限滚动加载更多
7. 服务启动时自动预热（若无今日新闻），每天 08:00 定时刷新

### 运行时配置
- `data/config.json` — 模型配置 + 主题/分类，首次启动自动创建
- API Key 优先级：环境变量 `DEEPSEEK_API_KEY` > 文件 config.json
- MongoDB 连接：环境变量 `MONGO_URI`（默认 `mongodb://localhost:27017/ai-news-daily`）
- 模型和主题可在 `/settings` 页面配置（无需改代码）
- Claude Code CLI 权限配置：`.claude/settings.local.json`（bypassPermissions 模式）

### 关键文件
- `packages/shared/src/index.ts` — 所有共享类型、接口、默认值、常量
- `packages/server/src/config.ts` — 运行时配置加载/保存 + MongoDB URI/端口获取
- `packages/server/src/services/db.ts` — MongoDB 连接 + Mongoose 模型（News, GenerationStatus）
- `packages/server/src/services/news-service.ts` — 新闻 CRUD + Claude Code CLI 生成 + JSON 解析容错 + 预热/刷新
- `packages/server/src/services/scheduler.ts` — 每天 08:00 定时刷新
- `packages/server/src/utils/logger.ts` — 带时间戳的彩色日志输出 + 写入 logs/ 目录
- `packages/server/src/routes/news.ts` — GET /api/news, POST /api/news/generate, GET /api/news/generate-status, GET /api/news/:id, GET /api/news/topics, GET /api/news/categories
- `packages/server/src/routes/settings.ts` — GET/PUT /api/settings, CRUD /api/settings/topics, POST /api/settings/test-model
- `packages/server/src/middleware/error.ts` — 全局错误处理
- `packages/client/src/context/NewsContext.tsx` — 新闻状态管理 (useReducer)
- `packages/client/src/context/ThemeContext.tsx` — 暗色模式 (localStorage)
- `packages/client/src/hooks/useNews.ts` — 新闻数据获取 hook，含 refreshNews（触发生成 + 轮询）
- `packages/client/src/pages/Home.tsx` — 首页：主题选择 + 分类标签 + 搜索 + 时间筛选 + 无限滚动列表
- `packages/client/src/pages/Settings.tsx` — 设置页：模型配置表单 + 主题 CRUD

### 错误处理
- Claude Code 异常 → 映射为 IApiError code + HTTP 状态码（CLAUDE_API_ERROR: 503, CLAUDE_PERMISSION_ERROR: 403, DEEPSEEK_PARSE_ERROR: 502 等）
- 前端 fetch 封装 → 标准化为 { error: IApiError } → ErrorState 组件 + 重试按钮
- 生成失败时原始响应保存到 `data/debug/` 目录便于排查
- 全局错误中间件兜底，永不泄漏 stack trace
- 同一分类并发生成自动去重（inFlight Map）

### 状态组件
- LoadingSkeleton — 初始加载骨架屏
- EmptyState — 无结果占位（含"生成新闻"按钮触发异步生成）
- ErrorState — 错误 + 重试按钮

## 常见问题
- 首次启动需要 MongoDB 运行中 → 连接失败则进程退出
- 首次启动无今日新闻 → 自动预热生成所有分类
- 需要安装 Claude Code CLI（`npm install -g @anthropic-ai/claude-code`）
- Claude Code 返回格式异常 → 自动正则提取 JSON 兜底（支持 markdown 代码块、独立 JSON 对象提取），有效条目 < 3 则报错
- 生成失败 → 查看 `data/debug/` 目录下的原始响应文件，或查看 `logs/` 目录日志

## 文档
- 设计文档 v1（JSON 缓存 + DeepSeek）：`docs/superpowers/specs/2026-05-12-ai-news-daily-design.md`
- 设计文档 v2（MongoDB + Claude Code CLI）：`docs/superpowers/specs/2026-05-13-ai-news-daily-design-v2.md`
- 实现计划 v1：`docs/superpowers/plans/2026-05-12-ai-news-daily-plan.md`
- 实现计划 v2（重构记录）：`docs/superpowers/plans/2026-05-13-ai-news-daily-plan-v2.md`
