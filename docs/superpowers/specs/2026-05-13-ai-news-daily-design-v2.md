# AI News Daily — 设计文档 v2 (MongoDB + Claude Code CLI)

> **前版:** `2026-05-12-ai-news-daily-design.md`（JSON 缓存 + DeepSeek API）
> **变更摘要:** v2 将缓存从 JSON 文件迁移到 MongoDB，新闻生成从 DeepSeek API 改为本地 Claude Code CLI（内置 WebSearch），引入异步生成 + 轮询模式，增加定时刷新和日志系统。

## 概述 / Overview

基于本地 Claude Code CLI（内置 WebSearch）聚合开发者新闻的 Web 应用。用户可按可配置的主题和分类浏览新闻。新闻数据存储在 MongoDB 中，生成过程为异步模式（触发 → 后台生成 → 轮询状态 → 读取结果）。项目基于 pnpm workspaces monorepo 组织。

## 技术栈 / Tech Stack

| 层 Layer | 技术 Technology |
|-----------|----------------|
| 包管理器 Package manager | pnpm (workspaces) |
| 后端 Backend | Express + TypeScript，tsx 运行 |
| 前端 Frontend | React 18 + TypeScript + Vite |
| UI 库 UI Library | Ant Design 5.x，Tailwind CSS 4 |
| 路由 Routing | react-router v6 |
| 数据库 Database | MongoDB + Mongoose 9.x |
| AI 生成 AI Generation | 本地 Claude Code CLI（`claude` 命令，child_process 调用，内置 WebSearch） |
| 模型测试 Model Test | DeepSeek API（OpenAI 兼容，openai SDK，仅 Settings 页测试连接） |
| 日志 Logging | 自定义 logger（彩色控制台 + `logs/YYYY-MM-DD.log` 文件） |
| 定时任务 Scheduler | setInterval 检测 08:00 触发每日刷新 |

## 项目结构 / Project Structure

```
ai-news-daily/
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
├── .env                          # MONGO_URI + DEEPSEEK_API_KEY + PORT
├── .env.example
├── .gitignore
├── .claude/
│   └── settings.local.json       # Claude Code CLI 权限配置 (bypassPermissions)
├── packages/
│   ├── shared/
│   │   └── src/
│   │       └── index.ts          # 所有共享类型、接口、默认值、常量
│   ├── server/
│   │   ├── package.json          # + mongoose 依赖
│   │   └── src/
│   │       ├── index.ts          # 入口：连接 MongoDB → 启 HTTP → 启动调度器 → 预热
│   │       ├── app.ts            # Express 配置 + 请求日志中间件
│   │       ├── config.ts         # 配置加载 + getMongoUri() / getPort()
│   │       ├── routes/
│   │       │   ├── news.ts       # GET /api/news, POST /generate, GET /generate-status, GET /:id
│   │       │   └── settings.ts   # CRUD /api/settings/* + POST test-model
│   │       ├── services/
│   │       │   ├── db.ts         # MongoDB 连接 + Mongoose 模型 (News, GenerationStatus)
│   │       │   ├── news-service.ts # 新闻 CRUD + Claude Code CLI 生成 + JSON 解析 + 预热
│   │       │   └── scheduler.ts  # 每天 08:00 定时刷新
│   │       ├── middleware/
│   │       │   └── error.ts      # 全局错误处理
│   │       └── utils/
│   │           └── logger.ts     # 日志工具（彩色输出 + 文件写入）
│   └── client/
│       └── src/
│           ├── api/client.ts     # fetch 封装 (get/post/put/del)
│           ├── context/
│           │   ├── NewsContext.tsx
│           │   └── ThemeContext.tsx
│           ├── hooks/
│           │   ├── useNews.ts        # 含 refreshNews（触发异步生成 + 轮询）
│           │   ├── useInfiniteScroll.ts
│           │   └── useDarkMode.ts
│           ├── components/       # Layout, NewsCard, NewsList, NewsDetail, etc.
│           └── pages/
│               ├── Home.tsx      # 含"生成新闻"按钮触发异步生成
│               └── Settings.tsx  # 含 test-model 连接测试
├── data/
│   ├── config.json               # 运行时配置（模型 + 主题）
│   └── debug/                    # 生成失败时保存的原始响应
├── logs/                         # 运行日志 (YYYY-MM-DD.log)
└── scripts/
    ├── migrate-cache.mjs         # JSON → MongoDB 迁移脚本
    └── migrate-cache.mongosh.js  # mongosh 版迁移脚本
```

## 数据流 / Data Flow（异步生成模式）

```
1. 前端 GET /api/news → Server 从 MongoDB 读取（永不阻塞）
   ├─ 有数据 → 分页返回
   └─ 无数据 → 返回空数组（meta.cached = false）

2. 用户点击"生成新闻"（或首次自动预热）
   → POST /api/news/generate { topicId, categoryId, date }
   → Server 返回 { status: "started" }（立即响应，不等待）
   → 后台执行 Claude Code CLI（child_process.exec）

3. 前端轮询 GET /api/news/generate-status?topicId=...&categoryId=...&date=...
   → 状态：idle → generating → done / error
   → done 后重新 GET /api/news 获取新闻

4. Claude Code CLI 内部流程：
   → 构造中文 Prompt（含 WebSearch 指令）
   → shell 执行：claude --settings .claude/settings.local.json --permission-mode bypassPermissions -p "..."
   → 解析 stdout JSON（支持 markdown 代码块提取、正则兜底、独立对象提取）
   → 逐条校验必填字段 → 写入 MongoDB → 更新 GenStatus
   → 失败时保存原始响应到 data/debug/

5. 服务启动时：
   → 连接 MongoDB（失败则退出）
   → 启动 HTTP server
   → 启动定时调度器（每天 08:00 刷新）
   → 检查今日新闻 → 若无则自动预热所有分类
```

## API 设计 / API Design

### 新闻端点 / News Endpoints

```
GET  /api/news
  ?topic=ai-dev
  &category=llm
  &page=1                  （默认 1）
  &pageSize=10             （默认 10，上限 20）
  &date=2026-05-13
  &search=agent
→ IApiResponse<INewsItem>

GET  /api/news/:id
→ INewsItem

GET  /api/news/topics
→ ITopicConfig[]

GET  /api/news/categories?topic=ai-dev
→ ICategory[]

POST /api/news/generate           ← NEW v2
  Body: { topicId, categoryId, date }
→ { status: "started", key }

GET  /api/news/generate-status    ← NEW v2
  ?topicId=...&categoryId=...&date=...
→ { status: "idle" | "generating" | "done" | "error", itemsCount?, error? }
```

### 设置端点 / Settings Endpoints

```
GET    /api/settings              → IAppConfig（apiKey 脱敏）
PUT    /api/settings/model        → 更新模型配置
POST   /api/settings/test-model   → 测试模型连接（使用 OpenAI SDK）
GET    /api/settings/topics       → ITopicConfig[]
PUT    /api/settings/topics/:id   → 更新某主题
POST   /api/settings/topics       → 新增主题
DELETE /api/settings/topics/:id   → 删除主题
```

### 数量限制 / Limits

| 层级 | 限制 | 说明 |
|------|------|------|
| 模型调用 | 每次最多 **15 条**/分类/天 | MODEL_GENERATE_LIMIT |
| API 分页 | 每页最多 **20 条**，默认 **10 条** | 前端分页 |
| 并发生成 | 同一 key 同时只允许一个生成任务 | inFlight Map 去重 |
| Claude Code 超时 | 180 秒 | execAsync timeout |

## 数据库设计 / Database Design（MongoDB）

### News 集合

```ts
interface INewsDoc {
  id: string;          // "{date}_{categoryId}_{index}"
  title: string;
  summary: string;
  content: string;
  category: string;
  topicId: string;
  date: string;        // "YYYY-MM-DD"
  source: string;
  url?: string;
  publishedAt: string;
  createdAt: Date;
}
// 索引: { topicId:1, category:1, date:1 }, { date:1 }
```

### GenerationStatus 集合

```ts
interface IGenerationStatusDoc {
  key: string;         // "{topicId}_{categoryId}_{date}"
  topicId: string;
  categoryId: string;
  date: string;
  status: 'pending' | 'generating' | 'done' | 'error';
  itemsCount?: number;
  error?: string;
  updatedAt: Date;
}
// 索引: { topicId:1, categoryId:1, date:1 }
```

## Claude Code CLI 集成 / Claude Code CLI Integration

### 调用方式

```ts
import { exec } from 'node:child_process';
const execAsync = promisify(exec);

const cmd = `claude --settings .claude/settings.local.json --permission-mode bypassPermissions -p "${escapedPrompt}" < /dev/null`;
const result = await execAsync(cmd, { timeout: 180000, maxBuffer: 1024 * 1024 });
```

### Prompt 模板

```
你是{topic.name}领域的日报编辑。请使用WebSearch工具搜索关于"{category.name}（{category.promptHint}）"的最新真实新闻（日期：{date}），然后整理为15条JSON新闻简报。

要求：
1. 必须先搜索再整理，每条新闻基于真实搜索结果
2. title、source、url 必须来自搜索结果
3. summary 100字内，content 300-500字
4. source 填真实媒体/博客名，url 填原文链接
5. 聚焦开发者视角：新工具、开源项目、论文、行业趋势

只输出纯JSON数组，不要markdown代码块、不要解释：
[{"title":"...","summary":"...","content":"...","source":"...","url":"https://..."}]
```

### 容错处理 / Error Resilience

1. 直接 `JSON.parse()` — 优先尝试
2. 从 markdown 代码块提取 — 正则匹配 ` ```json ... ``` `
3. 正则提取 JSON 数组 — `/[\\s*\{[\s\S]*?\}\s*\]/`
4. 修复常见错误后重试 — 移除尾随逗号、单引号转双引号
5. 独立 JSON 对象提取 — 手动解析 `{...}` 边界，筛选含 "title" 的对象
6. 有效条目 < 3 → 报错，原始响应保存到 `data/debug/`

## 运行时配置 / Runtime Config

**存储位置：** `data/config.json`，首次启动自动创建。

**环境变量（`.env`）：**
```bash
MONGO_URI=mongodb://localhost:27017/ai-news-daily
DEEPSEEK_API_KEY=sk-your-key    # 仅用于 Settings 页测试连接
PORT=3001
```

**API Key 优先级：** 环境变量 `DEEPSEEK_API_KEY` > `data/config.json`

## 错误处理 / Error Handling

| 代码 Code | HTTP 状态码 | 消息 Message |
|-----------|------------|-------------|
| `CLAUDE_API_ERROR` | 503 | Claude Code 执行失败 |
| `CLAUDE_PERMISSION_ERROR` | 403 | Claude Code 权限不足 |
| `DEEPSEEK_PARSE_ERROR` | 502 | AI 返回数据格式异常 |
| `DEEPSEEK_API_ERROR` | 503 | AI 服务暂时不可用（test-model） |
| `INVALID_PARAMS` | 400 | 参数校验失败 |
| `NOT_FOUND` | 404 | 新闻不存在 |
| `INTERNAL_ERROR` | 500 | 服务器内部错误 |

服务端永不泄漏 stack trace。生成失败时原始响应保存到 `data/debug/` 便于排查。

## 日志系统 / Logging

- 控制台：带时间戳的彩色输出（`[HH:MM:SS]` 前缀，颜色区分级别）
- 文件：`logs/YYYY-MM-DD.log`（无 ANSI 颜色码，ISO 时间戳）
- 级别：INFO（青）、SUCCESS（绿）、WARN（黄）、ERROR（红）
- 测试环境（`NODE_ENV=test`）禁用输出

## 前端架构 / Frontend Architecture

与 v1 基本一致，主要变更：

- `useNews` hook 新增 `refreshNews()` 方法：触发生成 → 轮询状态 → 重新加载
- `Home.tsx` 刷新按钮改为调用 `refreshNews()`
- `EmptyState` 增加"生成新闻"按钮触发异步生成
- `Settings.tsx` 增加 `test-model` 连接测试按钮

## 开发流程 / Development Flow

1. 确保 MongoDB 已启动（默认 `localhost:27017`）
2. 确保已安装 Claude Code CLI：`npm install -g @anthropic-ai/claude-code`
3. 根目录执行 `pnpm install`
4. 配置 `.env`：`MONGO_URI` + `DEEPSEEK_API_KEY`（可选）
5. `pnpm dev` → 同时启动 server（:3001）和 client（:5173）
6. 浏览器打开 `http://localhost:5173`
