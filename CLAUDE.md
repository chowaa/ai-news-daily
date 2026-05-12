# CLAUDE.md

## 项目概述
AI News Daily - 基于 LLM（DeepSeek API）聚合开发者新闻的 Web 应用。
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
- AI 服务：DeepSeek API（OpenAI 兼容，openai SDK）
- 缓存：JSON 文件（data/cache/YYYY-MM-DD.json，2 小时 TTL）
- 包管理：pnpm workspaces

## 架构要点

### 数据流
1. 前端请求 → Vite proxy `/api` → Express server
2. Server 先查 JSON 缓存 → 缓存未命中/过期 → 调用 DeepSeek API
3. 模型返回 JSON → 解析校验 → 写入缓存 → 分页返回前端
4. 前端 Context (useReducer) 管理状态 → 无限滚动加载更多

### 运行时配置
- `data/config.json` — 模型配置 + 主题/分类，首次启动自动创建
- API Key 优先级：环境变量 `DEEPSEEK_API_KEY` > 文件 config.json
- 模型和主题可在 `/settings` 页面配置（无需改代码）

### 关键文件
- `packages/shared/src/index.ts` — 所有共享类型、接口、默认值、常量
- `packages/server/src/config.ts` — 运行时配置加载/保存
- `packages/server/src/services/cache.ts` — JSON 缓存服务 (ICacheService → JsonCacheService)
- `packages/server/src/services/deepseek.ts` — DeepSeek API 客户端，含 JSON 解析容错
- `packages/server/src/routes/news.ts` — GET /api/news, /api/news/:id, /api/news/topics, /api/news/categories
- `packages/server/src/routes/settings.ts` — GET/PUT /api/settings, CRUD /api/settings/topics
- `packages/server/src/middleware/error.ts` — 全局错误处理 + 频率限制
- `packages/client/src/context/NewsContext.tsx` — 新闻状态管理 (useReducer)
- `packages/client/src/context/ThemeContext.tsx` — 暗色模式 (localStorage)
- `packages/client/src/pages/Home.tsx` — 首页：主题选择 + 分类标签 + 搜索 + 时间筛选 + 无限滚动列表
- `packages/client/src/pages/Settings.tsx` — 设置页：模型配置表单 + 主题 CRUD

### 错误处理
- 模型异常 → 映射为 IApiError code + HTTP 状态码（DEEPSEEK_API_ERROR: 503, DEEPSEEK_PARSE_ERROR: 502 等）
- 前端 fetch 封装 → 标准化为 { error: IApiError } → ErrorState 组件 + 重试按钮
- 全局错误中间件兜底，永不泄漏 stack trace

### 状态组件
- LoadingSkeleton — 初始加载骨架屏
- EmptyState — 无结果占位
- ErrorState — 错误 + 重试按钮

## 常见问题
- 首次启动无 API Key → Settings 页面配置 → 保存到 data/config.json
- DeepSeek 返回格式异常 → 自动正则提取 JSON 兜底，有效条目 < 3 则报错
- 同一分类 1 分钟内不重复请求（频率限制）

## 文档
- 设计文档：`docs/superpowers/specs/2026-05-12-ai-news-daily-design.md`
- 实现计划：`docs/superpowers/plans/2026-05-12-ai-news-daily-plan.md`
