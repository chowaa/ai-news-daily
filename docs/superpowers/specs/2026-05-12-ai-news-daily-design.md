# AI News Daily — 设计文档 / Design Spec

## 概述 / Overview

基于 LLM（DeepSeek API）聚合开发者新闻的 Web 应用。用户可按可配置的主题和分类浏览新闻。项目基于 pnpm workspaces monorepo 组织。

A web application that aggregates developer-focused news using LLM (DeepSeek API). Users can browse news by configurable topics and categories. Organized as a pnpm workspaces monorepo.

## 技术栈 / Tech Stack

| 层 Layer | 技术 Technology |
|-----------|----------------|
| 包管理器 Package manager | pnpm (workspaces) |
| 后端 Backend | Express + TypeScript，tsx 运行 |
| 前端 Frontend | React 18 + TypeScript + Vite |
| UI 库 UI Library | Ant Design 5.x（按需引入），Tailwind CSS |
| 路由 Routing | react-router v6 |
| AI 服务 AI Service | DeepSeek API（OpenAI 兼容协议） |
| 缓存 Cache | 按日期分 JSON 文件，2 小时有效期 |
| 测试 Testing | Vitest + Playwright（后续加入） |

## 项目结构 / Project Structure

```
ai-news-daily/
├── pnpm-workspace.yaml
├── package.json                  # 根配置：workspace 脚本
├── tsconfig.base.json            # 共享 TS 配置
├── .env                          # 默认 DEEPSEEK_API_KEY
├── .gitignore
├── packages/
│   ├── shared/                   # 共享类型
│   │   ├── package.json
│   │   └── src/
│   │       ├── index.ts          # 统一导出
│   │       ├── news.ts           # INewsItem, ICategory, ITopicConfig
│   │       └── api.ts            # IApiResponse, IApiError, IPagination
│   ├── server/                   # Express 后端
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts          # 入口，监听 :3001
│   │       ├── app.ts            # Express 配置（cors/json/路由/错误中间件）
│   │       ├── config.ts         # 加载/保存 data/config.json，env 兜底
│   │       ├── routes/
│   │       │   ├── news.ts       # GET /api/news, GET /api/news/:id
│   │       │   └── settings.ts   # GET/PUT /api/settings/*
│   │       ├── services/
│   │       │   ├── deepseek.ts   # DeepSeek API 客户端（openai SDK）
│   │       │   └── cache.ts      # ICacheService → JsonCacheService
│   │       └── middleware/
│   │           └── error.ts      # 全局错误处理 + 频率限制
│   └── client/                   # React 前端
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts        # API 代理 /api → :3001
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           ├── api/
│           │   └── client.ts     # fetch 封装，错误标准化
│           ├── context/
│           │   ├── NewsContext.tsx
│           │   └── ThemeContext.tsx
│           ├── components/
│           │   ├── Layout.tsx
│           │   ├── CategoryTabs.tsx
│           │   ├── NewsCard.tsx
│           │   ├── NewsList.tsx       # 无限滚动容器
│           │   ├── NewsDetail.tsx     # 弹窗/抽屉
│           │   ├── SearchBar.tsx
│           │   ├── TimeFilter.tsx
│           │   ├── ThemeToggle.tsx
│           │   ├── LoadingSkeleton.tsx
│           │   ├── EmptyState.tsx
│           │   └── ErrorState.tsx
│           ├── pages/
│           │   ├── Home.tsx
│           │   └── Settings.tsx
│           │       ├── ModelSettings.tsx
│           │       └── TopicManager.tsx
│           ├── hooks/
│           │   ├── useNews.ts        # useContext(NewsContext)
│           │   ├── useInfiniteScroll.ts
│           │   └── useDarkMode.ts
│           └── styles/
│               └── index.css         # Tailwind 入口
├── data/
│   ├── cache/                    # 运行时缓存文件
│   └── config.json               # 运行时配置
```

## Monorepo 配置 / Monorepo Configuration

**pnpm-workspace.yaml**
```yaml
packages:
  - 'packages/*'
```

**包命名 / Package naming:**
- `@ai-news/shared` — 共享类型
- `@ai-news/server` — 后端
- `@ai-news/client` — 前端

**根 package.json 脚本：**
```json
{
  "scripts": {
    "dev": "pnpm --parallel -r dev",
    "dev:server": "pnpm --filter @ai-news/server dev",
    "dev:client": "pnpm --filter @ai-news/client dev",
    "build": "pnpm -r build",
    "typecheck": "pnpm -r typecheck"
  }
}
```

## 共享类型 / Shared Types (`@ai-news/shared`)

```ts
// === news.ts ===
type CategoryId = string;

interface ICategory {
  id: CategoryId;
  name: string;        // 显示名称 / display name
  promptHint: string;  // 给模型的描述 / description for the model
}

interface ITopicConfig {
  id: string;
  name: string;
  categories: ICategory[];
}

interface INewsItem {
  id: string;
  title: string;
  summary: string;      // 摘要，100 字内
  content: string;      // 正文，300-500 字
  category: CategoryId;
  source: string;       // 来源
  url?: string;         // 原始链接（如有）
  publishedAt: string;  // ISO 8601
}

// === api.ts ===
interface IPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

interface IApiResponse<T> {
  data: T[];
  pagination: IPagination;
  meta: {
    cached: boolean;
    cachedAt?: string;
  };
}

interface IApiError {
  code: string;     // 机器可读 / machine-readable
  message: string;  // 人类可读 / human-readable
}

interface IModelConfig {
  provider: string;
  apiKey: string;
  baseURL: string;
  modelName: string;
}

interface IAppConfig {
  model: IModelConfig;
  topics: ITopicConfig[];
}
```

## API 设计 / API Design

### 新闻端点 / News Endpoints

```
GET  /api/news
  ?topic=ai-dev
  &category=llm
  &page=1                  （默认 1）
  &pageSize=10             （默认 10，上限 20）
  &date=2026-05-12
  &search=agent
  &forceRefresh=false
→ IApiResponse<INewsItem>

GET  /api/news/:id
→ INewsItem

GET  /api/news/topics
→ ITopicConfig[]

GET  /api/news/categories?topic=ai-dev
→ ICategory[]
```

### 设置端点 / Settings Endpoints

```
GET    /api/settings                     → IAppConfig（apiKey 脱敏：仅前后各 4 位）
PUT    /api/settings/model               → 更新模型配置
GET    /api/settings/topics              → ITopicConfig[]
PUT    /api/settings/topics/:id          → 更新某主题
POST   /api/settings/topics              → 新增主题
DELETE /api/settings/topics/:id          → 删除主题
```

### 数量限制 / Limits

| 层级 | 限制 | 说明 |
|------|------|------|
| 模型调用 / Model call | 每次最多 **15 条**/分类/天 | 控制 token 消耗 |
| API 分页 / Pagination | 每页最多 **20 条**，默认 **10 条** | 防止一次返回过多 |
| 频率限制 / Rate limit | 同一 `{date}_{category}` 1 分钟内不重复请求 | 即使用户点击强制刷新 |

## 运行时配置 / Runtime Config

**存储位置：** `data/config.json`，首次启动自动创建默认值。

**默认模型配置：**
```json
{
  "model": {
    "provider": "deepseek",
    "apiKey": "",
    "baseURL": "https://api.deepseek.com/v1",
    "modelName": "deepseek-v4-pro"
  },
  "topics": [
    {
      "id": "ai-dev",
      "name": "AI 开发",
      "categories": [
        { "id": "llm", "name": "大模型", "promptHint": "大语言模型技术与应用" },
        { "id": "tools", "name": "工具链", "promptHint": "AI 开发工具与框架" },
        { "id": "opensource", "name": "开源项目", "promptHint": "开源 AI 项目与社区" },
        { "id": "industry", "name": "行业动态", "promptHint": "AI 行业趋势与政策" }
      ]
    }
  ]
}
```

模型配置和主题均可在设置页面（`/settings`）中修改。

Both model config and topics are editable from the Settings page (`/settings`).

## DeepSeek API 集成 / DeepSeek API Integration

### 客户端 / Client

使用 `openai` npm SDK，设置 DeepSeek base URL。DeepSeek 与 OpenAI 协议兼容。

```ts
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: config.model.apiKey,
  baseURL: config.model.baseURL,
});
```

### Prompt 模板

```
你是一个 {topic.name} 领域的日报编辑。
为分类 "{category.name}（{category.promptHint}）"生成 {count} 条今天的新闻。
日期：{today}

要求：
1. 每条新闻包含：标题、摘要（100 字内）、正文（300-500 字）、来源
2. 聚焦开发者视角：新工具发布、开源项目、论文解读、行业趋势
3. 吸引人但不标题党

严格以 JSON 数组格式返回：
[{"title":"...","summary":"...","content":"...","source":"..."}]
```

### 调用参数 / Parameters

```ts
{
  model: config.model.modelName,
  messages: [{ role: 'system', content: prompt }],
  temperature: 0.8,
  max_tokens: 4096,
}
```

### 容错处理 / Error Resilience

1. `JSON.parse()` 包在 try-catch 中，失败时用正则提取 JSON 片段兜底
2. 逐条校验必填字段（title/summary/content），剔除不完整条目
3. 有效条目 < 3 条 → 返回错误，提示用户稍后重试

### 错误码 / Error Codes

| 代码 Code | HTTP 状态码 | 消息 Message |
|-----------|------------|-------------|
| `DEEPSEEK_API_ERROR` | 503 | AI 服务暂时不可用，请稍后重试 |
| `DEEPSEEK_PARSE_ERROR` | 502 | AI 返回数据格式异常，请刷新重试 |
| `INVALID_PARAMS` | 400 | 参数校验失败 |
| `NOT_FOUND` | 404 | 新闻不存在 |
| `CACHE_ERROR` | 500 | 缓存读写失败 |
| `RATE_LIMIT` | 429 | 请求太频繁，请稍等 |

## 缓存策略 / Cache Strategy

### 实现 / Implementation

定义 `ICacheService` 接口，`JsonCacheService` 实现。缓存文件存储于 `data/cache/YYYY-MM-DD.json`。

### 文件结构 / Structure

```json
{
  "date": "2026-05-12",
  "topics": {
    "ai-dev": {
      "categories": {
        "llm": {
          "items": [...],
          "cachedAt": "2026-05-12T10:30:00Z",
          "expiresAt": "2026-05-12T12:30:00Z"
        }
      }
    }
  }
}
```

### 规则 / Rules

- 有效期：每个分类 2 小时
- `forceRefresh=true` 跳过缓存，成功后更新文件
- 缓存文件不存在 → 空状态，触发 API 调用
- 缓存读取失败 → 降级返回空数组，附带 `CACHE_ERROR`

## 前端架构 / Frontend Architecture

### 路由 / Routing

```
/           → 首页（新闻浏览）
/settings   → 设置页（模型 + 主题配置）
```

### 状态管理 / State Management

两个 React Context，不引入外部库：

**NewsContext** — `useReducer`，action 类型：
- `SET_TOPIC` / `SET_CATEGORY` / `SET_DATE` / `SET_SEARCH`
- `FETCH_START` / `FETCH_SUCCESS` / `FETCH_ERROR`
- `LOAD_MORE_START` / `LOAD_MORE_SUCCESS` / `LOAD_MORE_ERROR`
- `SELECT_ITEM` / `CLEAR_SELECTION`

**ThemeContext** — `useState` + `useEffect`：
- 初始化读取 `localStorage.getItem('theme')`
- 切换时 `document.documentElement.classList.toggle('dark')`

### 无限滚动 / Infinite Scroll

`useInfiniteScroll` hook：
- `IntersectionObserver` 监听列表底部哨兵元素
- 可见且 `page < totalPages` 时触发 `loadMore()`
- 返回 `{ sentinelRef }` 挂到哨兵 `<div>` 上

### 暗色模式 / Dark Mode

- Tailwind `darkMode: 'class'`
- ThemeContext 初始化读 localStorage，默认跟随系统 `prefers-color-scheme`
- 切换同时写 localStorage 和 `<html>` class

### 加载/空/错误状态

| 状态 | 组件 | 表现 |
|------|------|------|
| 初始加载 | `LoadingSkeleton` | 3-4 个卡片骨架屏 |
| 加载更多 | 列表底部 Spin | 小型加载动画 |
| 网络/AI 错误 | `ErrorState` | 图标 + 提示 + 重试按钮 |
| 搜索无结果 | `EmptyState` | 图标 + "没有找到相关新闻" |
| 空分类 | `EmptyState` | 图标 + "该分类暂无新闻，正在生成..." |

## 错误处理流程 / Error Handling Flow

```
DeepSeek 异常/解析失败/超时
  → server: catch → 映射为 ApiError code + HTTP 状态码
    → client: fetch 封装 → 标准化为 { error: IApiError }
      → component: 渲染 ErrorState + 重试回调
```

服务端永不泄漏 stack trace。所有错误经全局错误中间件统一处理。

## 测试策略 / Testing Strategy（后续加入）

| 范围 Scope | 工具 Tool | 目标 Target |
|-----------|----------|-------------|
| `cache.ts` 单元 | Vitest | JSON 读写、过期判断、分页 |
| `deepseek.ts` 单元 | Vitest | Prompt 拼接、JSON 解析容错（mock SDK） |
| news 路由集成 | Vitest | 请求 → 路由 → 缓存命中/未命中 → 响应（mock deepseek 服务层） |
| `NewsCard` 组件 | Vitest + RTL | 渲染 title/summary/source，点击展开 |
| `useNews` hook | Vitest + RTL | dispatch action，状态切换 |
| 首页 E2E | Playwright | 加载 → 分类标签可见 → 卡片渲染 → 无报错 |
| 切换分类 E2E | Playwright | 点击标签 → 列表刷新 |
| 搜索空结果 E2E | Playwright | 输入无意义关键词 → 空状态展示 |

E2E 测试使用 mock API 响应（MSW 或 Playwright route interception），不发起真实 API 调用。

## 开发流程 / Development Flow

1. 根目录执行 `pnpm install`
2. 配置 `.env` 设置 `DEEPSEEK_API_KEY=sk-xxx`
3. `pnpm dev` → 同时启动 server（:3001）和 client（:5173）
4. 浏览器打开 `http://localhost:5173`
