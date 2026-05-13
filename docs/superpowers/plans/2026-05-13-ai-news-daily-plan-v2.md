# AI News Daily 实现计划 v2 — MongoDB + Claude Code CLI 重构

> **前版:** `2026-05-12-ai-news-daily-plan.md`（JSON 缓存 + DeepSeek API 同步生成）
> **对应提交:** `e3c7ff9` refactor(server/client): MongoDB + Claude Code CLI 异步生成重构
>
> 本文件记录 v1 → v2 的架构变更，原始 20-task 实现计划见 v1 文档。

**目标 / Goal:** 将新闻存储从 JSON 文件缓存迁移到 MongoDB，新闻生成从 DeepSeek API 同步调用改为本地 Claude Code CLI 异步生成 + 轮询模式。

**变更范围 / Scope:** server 端核心重构，client 端新增异步生成交互，shared 类型基本不变。

---

## 变更总览 / Change Summary

| 模块 | v1 | v2 |
|------|----|----|
| 数据存储 | JSON 文件 `data/cache/YYYY-MM-DD.json` | MongoDB (`News` + `GenerationStatus` 集合) |
| AI 生成 | DeepSeek API（openai SDK 同步调用） | Claude Code CLI（`child_process.exec` 异步调用） |
| 生成模式 | 请求时同步阻塞生成 | 触发 → 后台生成 → 轮询状态 → 读取 |
| 缓存策略 | 2 小时 TTL JSON 文件 | MongoDB 持久化，无 TTL |
| 定时任务 | 无 | 每天 08:00 自动刷新 |
| 日志 | console.log | 自定义 logger（彩色 + 文件） |
| 启动流程 | 直接监听端口 | MongoDB 连接 → HTTP 启动 → 调度器 → 预热 |

---

## Task A: 数据库层 / Database Layer

**变更文件:**
- NEW: `packages/server/src/services/db.ts`
- REMOVED: `packages/server/src/services/cache.ts`

**Mongoose 模型:**

```ts
// News 集合
const newsSchema = new mongoose.Schema({
  id:       { type: String, required: true, unique: true },
  title:    { type: String, required: true },
  summary:  { type: String, required: true },
  content:  { type: String, required: true },
  category: { type: String, required: true },
  topicId:  { type: String, required: true },
  date:     { type: String, required: true },
  source:   { type: String, required: true },
  url:      { type: String },
  publishedAt: { type: String, required: true },
  createdAt:   { type: Date, default: () => new Date() },
});
// 索引: { topicId:1, category:1, date:1 }, { date:1 }

// GenerationStatus 集合
const genStatusSchema = new mongoose.Schema({
  key:        { type: String, required: true, unique: true },
  topicId:    { type: String, required: true },
  categoryId: { type: String, required: true },
  date:       { type: String, required: true },
  status:     { type: String, enum: ['pending','generating','done','error'], default: 'pending' },
  itemsCount: { type: Number },
  error:      { type: String },
  updatedAt:  { type: Date, default: () => new Date() },
});
// 索引: { topicId:1, categoryId:1, date:1 }

// 连接函数
export async function connectDB(uri: string): Promise<void> { ... }
```

**依赖变更:** `packages/server/package.json` 增加 `mongoose: ^9.6.2`

---

## Task B: 新闻服务 / News Service

**变更文件:**
- NEW: `packages/server/src/services/news-service.ts`
- REMOVED: `packages/server/src/services/deepseek.ts`

**核心函数:**

```ts
// 读取 — 从 MongoDB 查，永不阻塞
export async function getNews(topicId, categoryId, date): Promise<{ items, cachedAt }>

// 生成 — 调用 Claude Code CLI（异步）
export async function generateForCategory(topic, category, date, modelConfig): Promise<number>

// 内部实现 — Claude Code CLI 调用 + JSON 解析
async function doGenerate(topic, category, date, modelConfig, key): Promise<number>
  → 写入 GenStatus(status='generating')
  → execAsync('claude --settings ... -p "..."')
  → parseNewsResponse(stdout)  // 多级 JSON 提取
  → NewsModel.insertMany(docs)
  → 更新 GenStatus(status='done')

// 预热 & 刷新
export async function warmUp(): Promise<void>   // 所有分类并行生成
export async function refreshToday(): Promise<void>
export async function hasTodayNews(): Promise<boolean>

// 状态查询
export async function getGenStatus(topicId, categoryId, date): Promise<...>

// 按 ID 查询
export async function getNewsById(id): Promise<INewsItem | null>
```

**JSON 解析容错（多级兜底）:**
1. `JSON.parse()` 直接解析
2. 正则提取 markdown 代码块 ` ```json ... ``` `
3. 正则提取 JSON 数组 `[...]`
4. 修复尾随逗号、单引号等常见错误后重试
5. 逐个提取独立 JSON 对象（含 "title" 字段的 {...}）
6. 有效条目 < 3 → 保存原始响应到 `data/debug/` 并抛错

**并发生成去重:** 使用 `inFlight Map<string, Promise<number>>` 确保同一 key 只有一个生成任务。

---

## Task C: 日志系统 / Logger

**变更文件:**
- NEW: `packages/server/src/utils/logger.ts`

```ts
export const logger = {
  info(msg):    void  // 青色 [HH:MM:SS]
  success(msg): void  // 绿色
  warn(msg):    void  // 黄色
  error(msg):   void  // 红色
}
// 同时写入 logs/YYYY-MM-DD.log（无颜色，ISO 时间戳）
// NODE_ENV=test 时禁用
```

---

## Task D: 定时调度器 / Scheduler

**变更文件:**
- NEW: `packages/server/src/services/scheduler.ts`

```ts
export function startScheduler(): void  // setInterval 60s，检测 08:00 触发 refreshToday()
export function stopScheduler(): void   // clearInterval
```

---

## Task E: 路由更新 / Route Updates

**变更文件:**
- MODIFIED: `packages/server/src/routes/news.ts`
- MODIFIED: `packages/server/src/routes/settings.ts`

**news.ts 变更:**
- `GET /api/news` — 从 MongoDB 读取（不再调 DeepSeek），移除 `forceRefresh` 参数
- `POST /api/news/generate` — **新增**: 接收 `{topicId, categoryId, date}`，fire-and-forget 触发后台生成
- `GET /api/news/generate-status` — **新增**: 查询生成状态，供前端轮询
- `GET /api/news/:id` — 改为从 MongoDB 查询

**settings.ts 变更:**
- `POST /api/settings/test-model` — **新增**: 使用 OpenAI SDK 测试模型连接
- 其余端点不变

---

## Task F: 中间件更新 / Middleware Update

**变更文件:**
- MODIFIED: `packages/server/src/middleware/error.ts`

- 移除 `rateLimiter` 函数（频率限制改为并发生成去重）
- 新增错误码: `CLAUDE_API_ERROR`, `CLAUDE_PERMISSION_ERROR`
- 保留 `globalErrorHandler`

---

## Task G: 入口更新 / Entry Point

**变更文件:**
- MODIFIED: `packages/server/src/index.ts`

**新启动流程:**
1. `connectDB(mongoUri)` — 连接 MongoDB，失败则 `process.exit(1)`
2. `app.listen(port)` — 立即启动 HTTP server
3. `startScheduler()` — 启动定时调度器
4. `hasTodayNews()` — 检查今日新闻
   - 无 → `warmUp()` 异步预热所有分类
   - 有 → 跳过

---

## Task H: 配置更新 / Config Update

**变更文件:**
- MODIFIED: `packages/server/src/config.ts`

**新增函数:**
```ts
export function getMongoUri(): string  // process.env.MONGO_URI 或默认值
export function getPort(): number      // process.env.PORT 或 3001
```

**移除函数:** `getCacheDir()`

---

## Task I: Client 端变更 / Client Updates

**变更文件:**
- MODIFIED: `packages/client/src/hooks/useNews.ts`
- MODIFIED: `packages/client/src/pages/Home.tsx`
- MODIFIED: `packages/client/src/pages/Settings.tsx`

**useNews.ts 变更:**
- 新增 `refreshNews()` — 三步异步流程：
  1. `POST /api/news/generate` 触发后台生成
  2. 轮询 `GET /api/news/generate-status`（每 2s，最多 60 次）
  3. `done` → `fetchNews()` 重新加载；`error` → 抛错

**Home.tsx 变更:**
- 刷新按钮从 `doFetch(true)` 改为调用 `refreshNews()`
- 新增"生成新闻"按钮（分类无数据时显示）

**Settings.tsx 变更:**
- 新增"测试连接"按钮 → `POST /api/settings/test-model`

---

## Task J: 配置与脚本 / Config & Scripts

**新增文件:**
- `.claude/settings.local.json` — Claude Code CLI 权限配置
- `.env.example` — 更新为 `MONGO_URI` + `DEEPSEEK_API_KEY` + `PORT`
- `.gitignore` — 新增 `data/debug/`、`logs/`、`data/config.json`
- `scripts/migrate-cache.mjs` — JSON → MongoDB 迁移脚本
- `scripts/migrate-cache.mongosh.js` — mongosh 版迁移脚本
- `scripts/migrate_out.js` — 迁移辅助

---

## 迁移指南 / Migration Guide

**从 v1 升级到 v2:**

1. 确保 MongoDB 已安装并运行
2. 安装 Claude Code CLI: `npm install -g @anthropic-ai/claude-code`
3. 更新 `.env`：添加 `MONGO_URI`
4. 运行 `pnpm install`（安装 mongoose）
5. （可选）运行 `scripts/migrate-cache.mjs` 将旧 JSON 缓存迁移到 MongoDB
6. 启动 `pnpm dev`
