# AI News Daily 实现计划 / Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **给执行者：** 必须使用 subagent-driven-development（推荐）或 executing-plans 逐任务执行。步骤使用 `- [ ]` 复选框跟踪。

**目标 / Goal:** 构建一个 Monorepo Web 应用，使用 DeepSeek API 聚合开发者新闻，支持可配置的主题/分类、JSON 缓存和暗色模式 React 前端。
Build a monorepo web app that aggregates developer news using DeepSeek API with configurable topics/categories, JSON cache, and dark-mode React frontend.

**架构 / Architecture:** pnpm workspaces monorepo，含三个包 — `@ai-news/shared`（类型），`@ai-news/server`（Express + DeepSeek + JSON 缓存），`@ai-news/client`（React 18 + Vite + Ant Design + Tailwind）。运行时配置可在设置页面编辑。通过 Vite dev server 做 API 代理。
pnpm workspaces monorepo with three packages — `@ai-news/shared` (types), `@ai-news/server` (Express + DeepSeek + JSON cache), `@ai-news/client` (React 18 + Vite + Ant Design + Tailwind). Runtime config editable from Settings page. API proxy via Vite dev server.

**技术栈 / Tech Stack:** pnpm, TypeScript, Express, tsx, React 18, Vite, Ant Design 5.x, Tailwind CSS 4, react-router v6, openai SDK（用于 DeepSeek）

---

### Task 1: Root workspace config / 根工作区配置

**Files:**
- Create: `pnpm-workspace.yaml`
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.env`

- [ ] **Step 1: Create pnpm-workspace.yaml**

```yaml
packages:
  - 'packages/*'
```

- [ ] **Step 2: Create root package.json**

```json
{
  "private": true,
  "name": "ai-news-daily",
  "scripts": {
    "dev": "pnpm --parallel -r dev",
    "dev:server": "pnpm --filter @ai-news/server dev",
    "dev:client": "pnpm --filter @ai-news/client dev",
    "build": "pnpm -r build",
    "typecheck": "pnpm -r typecheck"
  }
}
```

- [ ] **Step 3: Create tsconfig.base.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "strict": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

- [ ] **Step 4: Create .gitignore**

```
node_modules/
dist/
.env
*.log
data/cache/
data/config.json
```

- [ ] **Step 5: Create .env**

```
DEEPSEEK_API_KEY=
```

- [ ] **Step 6: Verify and commit**

Run: `cd /d/Desktop/test/ai-news-daily && git add -A && git commit -m "feat: add root workspace config"`

Expected: all 5 files committed.

---

### Task 2: Shared package / 共享类型包 (@ai-news/shared)

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`

- [ ] **Step 1: Create packages/shared/package.json**

```json
{
  "name": "@ai-news/shared",
  "version": "0.1.0",
  "private": true,
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit"
  }
}
```

- [ ] **Step 2: Create packages/shared/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create packages/shared/src/index.ts**

```ts
// === news.ts ===
export type CategoryId = string;

export interface ICategory {
  id: CategoryId;
  name: string;
  promptHint: string;
}

export interface ITopicConfig {
  id: string;
  name: string;
  categories: ICategory[];
}

export interface INewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: CategoryId;
  source: string;
  url?: string;
  publishedAt: string;
}

// === api.ts ===
export interface IPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface IApiResponse<T> {
  data: T[];
  pagination: IPagination;
  meta: {
    cached: boolean;
    cachedAt?: string;
  };
}

export interface IApiError {
  code: string;
  message: string;
}

export interface IModelConfig {
  provider: string;
  apiKey: string;
  baseURL: string;
  modelName: string;
}

export interface IAppConfig {
  model: IModelConfig;
  topics: ITopicConfig[];
}

// === defaults ===
export const DEFAULT_MODEL_CONFIG: IModelConfig = {
  provider: 'deepseek',
  apiKey: '',
  baseURL: 'https://api.deepseek.com/v1',
  modelName: 'deepseek-v4-pro',
};

export const DEFAULT_TOPICS: ITopicConfig[] = [
  {
    id: 'ai-dev',
    name: 'AI 开发',
    categories: [
      { id: 'llm', name: '大模型', promptHint: '大语言模型技术与应用' },
      { id: 'tools', name: '工具链', promptHint: 'AI 开发工具与框架' },
      { id: 'opensource', name: '开源项目', promptHint: '开源 AI 项目与社区' },
      { id: 'industry', name: '行业动态', promptHint: 'AI 行业趋势与政策' },
    ],
  },
];

export const DEFAULT_APP_CONFIG: IAppConfig = {
  model: DEFAULT_MODEL_CONFIG,
  topics: DEFAULT_TOPICS,
};

export const MODEL_GENERATE_LIMIT = 15;
export const API_PAGE_SIZE_DEFAULT = 10;
export const API_PAGE_SIZE_MAX = 20;
export const CACHE_TTL_HOURS = 2;
```

- [ ] **Step 4: Verify types compile**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm install && pnpm --filter @ai-news/shared typecheck`

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add packages/shared/ && git commit -m "feat: add shared types package"
```

---

### Task 3: Server scaffold / 服务端脚手架

**Files:**
- Create: `packages/server/package.json`
- Create: `packages/server/tsconfig.json`

- [ ] **Step 1: Create packages/server/package.json**

```json
{
  "name": "@ai-news/server",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@ai-news/shared": "workspace:*",
    "express": "^4.21.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "openai": "^4.68.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17",
    "@types/node": "^22.0.0",
    "tsx": "^4.19.0",
    "typescript": "^5.6.0"
  }
}
```

- [ ] **Step 2: Create packages/server/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "module": "ESNext",
    "moduleResolution": "bundler"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Install dependencies**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm install`

Expected: packages installed without errors.

- [ ] **Step 4: Commit**

```bash
git add packages/server/package.json packages/server/tsconfig.json pnpm-lock.yaml && git commit -m "feat: add server scaffold"
```

---

### Task 4: Server config module / 服务端配置模块

**Files:**
- Create: `packages/server/src/config.ts`

- [ ] **Step 1: Create packages/server/src/config.ts**

```ts
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_APP_CONFIG, type IAppConfig, type IModelConfig, type ITopicConfig } from '@ai-news/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', 'data');
const CONFIG_PATH = path.join(DATA_DIR, 'config.json');

let cachedConfig: IAppConfig | null = null;

export function getDataDir(): string {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return DATA_DIR;
}

export function loadConfig(): IAppConfig {
  if (cachedConfig) return cachedConfig;

  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
      const fileConfig = JSON.parse(raw) as Partial<IAppConfig>;

      // Merge with defaults: env API key takes precedence
      const model: IModelConfig = {
        ...DEFAULT_APP_CONFIG.model,
        ...(fileConfig.model ?? {}),
        apiKey: fileConfig.model?.apiKey || process.env['DEEPSEEK_API_KEY'] || '',
      };

      const topics: ITopicConfig[] = fileConfig.topics ?? DEFAULT_APP_CONFIG.topics;

      cachedConfig = { model, topics };
    } else {
      // Create default config file
      const defaultConfig: IAppConfig = {
        ...DEFAULT_APP_CONFIG,
        model: {
          ...DEFAULT_APP_CONFIG.model,
          apiKey: process.env['DEEPSEEK_API_KEY'] || '',
        },
      };
      saveConfig(defaultConfig);
      cachedConfig = defaultConfig;
    }
  } catch {
    cachedConfig = {
      ...DEFAULT_APP_CONFIG,
      model: {
        ...DEFAULT_APP_CONFIG.model,
        apiKey: process.env['DEEPSEEK_API_KEY'] || '',
      },
    };
  }

  return cachedConfig;
}

export function saveConfig(config: IAppConfig): void {
  getDataDir();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
  cachedConfig = config;
}

export function getCacheDir(): string {
  const dir = path.join(getDataDir(), 'cache');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function reloadConfig(): IAppConfig {
  cachedConfig = null;
  return loadConfig();
}
```

- [ ] **Step 2: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/server typecheck`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add packages/server/src/config.ts && git commit -m "feat: add server config module"
```

---

### Task 5: Cache service / 缓存服务

**Files:**
- Create: `packages/server/src/services/cache.ts`

- [ ] **Step 1: Create packages/server/src/services/cache.ts**

```ts
import fs from 'node:fs';
import path from 'node:path';
import { CACHE_TTL_HOURS, type INewsItem, type ITopicConfig } from '@ai-news/shared';
import { getCacheDir } from '../config.js';

interface ICacheEntry {
  items: INewsItem[];
  cachedAt: string;
  expiresAt: string;
}

interface ICacheDay {
  date: string;
  topics: Record<string, {
    categories: Record<string, ICacheEntry>;
  }>;
}

export interface ICacheService {
  get(topicId: string, categoryId: string, date: string): INewsItem[] | null;
  set(topicId: string, categoryId: string, date: string, items: INewsItem[]): void;
  isExpired(topicId: string, categoryId: string, date: string): boolean;
  getCachedAt(topicId: string, categoryId: string, date: string): string | null;
}

export class JsonCacheService implements ICacheService {
  private loadDay(date: string): ICacheDay | null {
    try {
      const filePath = path.join(getCacheDir(), `${date}.json`);
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw) as ICacheDay;
    } catch {
      return null;
    }
  }

  private saveDay(day: ICacheDay): void {
    const filePath = path.join(getCacheDir(), `${day.date}.json`);
    fs.writeFileSync(filePath, JSON.stringify(day, null, 2), 'utf-8');
  }

  private ensureDay(date: string): ICacheDay {
    const existing = this.loadDay(date);
    if (existing) return existing;
    return { date, topics: {} };
  }

  get(topicId: string, categoryId: string, date: string): INewsItem[] | null {
    const day = this.loadDay(date);
    if (!day) return null;
    const entry = day.topics[topicId]?.categories[categoryId];
    if (!entry) return null;
    if (this.isExpired(topicId, categoryId, date)) return null;
    return entry.items;
  }

  set(topicId: string, categoryId: string, date: string, items: INewsItem[]): void {
    const day = this.ensureDay(date);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + CACHE_TTL_HOURS * 60 * 60 * 1000);

    if (!day.topics[topicId]) {
      day.topics[topicId] = { categories: {} };
    }
    day.topics[topicId]!.categories[categoryId] = {
      items,
      cachedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
    this.saveDay(day);
  }

  isExpired(topicId: string, categoryId: string, date: string): boolean {
    const day = this.loadDay(date);
    if (!day) return true;
    const entry = day.topics[topicId]?.categories[categoryId];
    if (!entry) return true;
    return new Date() >= new Date(entry.expiresAt);
  }

  getCachedAt(topicId: string, categoryId: string, date: string): string | null {
    const day = this.loadDay(date);
    if (!day) return null;
    const entry = day.topics[topicId]?.categories[categoryId];
    return entry?.cachedAt ?? null;
  }
}
```

- [ ] **Step 2: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/server typecheck`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add packages/server/src/services/cache.ts && git commit -m "feat: add cache service"
```

---

### Task 6: DeepSeek service / DeepSeek 服务

**Files:**
- Create: `packages/server/src/services/deepseek.ts`

- [ ] **Step 1: Create packages/server/src/services/deepseek.ts**

```ts
import OpenAI from 'openai';
import { MODEL_GENERATE_LIMIT, type ICategory, type INewsItem, type ITopicConfig, type IModelConfig } from '@ai-news/shared';

export interface IDeepSeekService {
  generateNews(topic: ITopicConfig, category: ICategory, date: string, modelConfig: IModelConfig): Promise<INewsItem[]>;
}

export class DeepSeekService implements IDeepSeekService {
  private requestMap = new Map<string, Promise<INewsItem[]>>();

  async generateNews(topic: ITopicConfig, category: ICategory, date: string, modelConfig: IModelConfig): Promise<INewsItem[]> {
    const cacheKey = `${date}_${topic.id}_${category.id}`;
    const existing = this.requestMap.get(cacheKey);
    if (existing) return existing;

    const promise = this.doGenerate(topic, category, date, modelConfig);
    this.requestMap.set(cacheKey, promise);

    // Auto-clean after 30s
    setTimeout(() => this.requestMap.delete(cacheKey), 30000);

    return promise;
  }

  private async doGenerate(topic: ITopicConfig, category: ICategory, date: string, modelConfig: IModelConfig): Promise<INewsItem[]> {
    const client = new OpenAI({
      apiKey: modelConfig.apiKey,
      baseURL: modelConfig.baseURL,
    });

    const systemPrompt = [
      `你是一个${topic.name}领域的日报编辑。`,
      `为分类"${category.name}（${category.promptHint}）"生成${MODEL_GENERATE_LIMIT}条${date}的新闻。`,
      '',
      '要求：',
      '1. 每条新闻包含：title（标题）、summary（摘要，100字内）、content（正文，300-500字）、source（来源）',
      '2. 聚焦开发者视角：新工具发布、开源项目、论文解读、行业趋势',
      '3. 吸引人但不标题党',
      '',
      '严格以 JSON 数组格式返回，不要包含其他内容：',
      '[{"title":"...","summary":"...","content":"...","source":"..."}]',
    ].join('\n');

    const response = await client.chat.completions.create({
      model: modelConfig.modelName,
      messages: [{ role: 'system', content: systemPrompt }],
      temperature: 0.8,
      max_tokens: 4096,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) {
      throw Object.assign(new Error('DeepSeek returned empty response'), { code: 'DEEPSEEK_API_ERROR' });
    }

    const items = this.parseResponse(text, category.id, date);
    return items;
  }

  private parseResponse(raw: string, categoryId: string, date: string): INewsItem[] {
    let parsed: unknown[] = [];

    try {
      parsed = JSON.parse(raw);
    } catch {
      // Regex fallback: extract JSON array from text
      const match = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch {
          throw Object.assign(new Error('Failed to parse AI response as JSON'), { code: 'DEEPSEEK_PARSE_ERROR' });
        }
      } else {
        throw Object.assign(new Error('Failed to parse AI response as JSON'), { code: 'DEEPSEEK_PARSE_ERROR' });
      }
    }

    if (!Array.isArray(parsed)) {
      throw Object.assign(new Error('AI response is not an array'), { code: 'DEEPSEEK_PARSE_ERROR' });
    }

    const validItems: INewsItem[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i] as Record<string, unknown>;
      if (typeof item.title === 'string' && typeof item.summary === 'string' && typeof item.content === 'string') {
        validItems.push({
          id: `${date}_${categoryId}_${i}`,
          title: item.title,
          summary: item.summary,
          content: item.content,
          category: categoryId,
          source: typeof item.source === 'string' ? item.source : 'DeepSeek',
          url: typeof item.url === 'string' ? item.url : undefined,
          publishedAt: new Date().toISOString(),
        });
      }
    }

    if (validItems.length < 3) {
      throw Object.assign(new Error(`Only ${validItems.length} valid items parsed (minimum 3 required)`), { code: 'DEEPSEEK_PARSE_ERROR' });
    }

    return validItems;
  }
}
```

- [ ] **Step 2: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/server typecheck`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add packages/server/src/services/deepseek.ts && git commit -m "feat: add deepseek service"
```

---

### Task 7: Error middleware + rate limiter / 错误中间件 + 频率限制

**Files:**
- Create: `packages/server/src/middleware/error.ts`

- [ ] **Step 1: Create packages/server/src/middleware/error.ts**

```ts
import type { Request, Response, NextFunction } from 'express';
import type { IApiError } from '@ai-news/shared';

const rateMap = new Map<string, number>();
const RATE_WINDOW_MS = 60_000; // 1 minute

export function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const key = `${req.path}_${req.query['category'] ?? 'all'}_${req.query['date'] ?? 'today'}`;
  const lastCall = rateMap.get(key);
  const now = Date.now();

  if (lastCall && (now - lastCall) < RATE_WINDOW_MS && req.query['forceRefresh'] === 'true') {
    res.status(429).json({
      code: 'RATE_LIMIT',
      message: '请求太频繁，请稍等',
    } satisfies IApiError);
    return;
  }

  rateMap.set(key, now);
  next();
}

export function globalErrorHandler(err: Error & { code?: string }, _req: Request, res: Response, _next: NextFunction): void {
  const code = err.code ?? 'INTERNAL_ERROR';
  const statusMap: Record<string, number> = {
    DEEPSEEK_API_ERROR: 503,
    DEEPSEEK_PARSE_ERROR: 502,
    INVALID_PARAMS: 400,
    NOT_FOUND: 404,
    CACHE_ERROR: 500,
    RATE_LIMIT: 429,
    INTERNAL_ERROR: 500,
  };

  const status = statusMap[code] ?? 500;
  const messageMap: Record<string, string> = {
    DEEPSEEK_API_ERROR: 'AI 服务暂时不可用，请稍后重试',
    DEEPSEEK_PARSE_ERROR: 'AI 返回数据格式异常，请刷新重试',
    INVALID_PARAMS: '参数校验失败',
    NOT_FOUND: '新闻不存在',
    CACHE_ERROR: '缓存读写失败',
    RATE_LIMIT: '请求太频繁，请稍等',
    INTERNAL_ERROR: '服务器内部错误',
  };

  // Never leak stack traces
  res.status(status).json({
    code,
    message: messageMap[code] ?? messageMap['INTERNAL_ERROR'],
  } satisfies IApiError);
}
```

- [ ] **Step 2: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/server typecheck`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add packages/server/src/middleware/ && git commit -m "feat: add error middleware and rate limiter"
```

---

### Task 8: Express app + routes / 应用与路由

**Files:**
- Create: `packages/server/src/app.ts`
- Create: `packages/server/src/routes/news.ts`
- Create: `packages/server/src/routes/settings.ts`

- [ ] **Step 1: Create packages/server/src/routes/news.ts**

```ts
import { Router } from 'express';
import { API_PAGE_SIZE_DEFAULT, API_PAGE_SIZE_MAX, type INewsItem } from '@ai-news/shared';
import { loadConfig } from '../config.js';
import { JsonCacheService } from '../services/cache.js';
import { DeepSeekService } from '../services/deepseek.js';

const router = Router();
const cache = new JsonCacheService();
const deepseek = new DeepSeekService();

// GET /api/news/topics
router.get('/topics', (_req, res) => {
  const config = loadConfig();
  res.json(config.topics);
});

// GET /api/news/categories?topic=ai-dev
router.get('/categories', (req, res) => {
  const config = loadConfig();
  const topicId = String(req.query.topic ?? config.topics[0]?.id ?? '');
  const topic = config.topics.find((t) => t.id === topicId);
  if (!topic) {
    res.status(404).json({ code: 'NOT_FOUND', message: '主题不存在' });
    return;
  }
  res.json(topic.categories);
});

// GET /api/news/:id
router.get('/:id', (req, res) => {
  // Find by ID across all cache files — in practice this scans today's cache
  const today = new Date().toISOString().slice(0, 10);
  const config = loadConfig();

  for (const topic of config.topics) {
    for (const category of topic.categories) {
      const items = cache.get(topic.id, category.id, today);
      if (items) {
        const found = items.find((item) => item.id === req.params.id);
        if (found) {
          res.json(found);
          return;
        }
      }
    }
  }

  res.status(404).json({ code: 'NOT_FOUND', message: '新闻不存在' });
  return;
});

// GET /api/news
router.get('/', async (req, res, next) => {
  try {
    const config = loadConfig();
    const topicId = String(req.query.topic ?? config.topics[0]?.id ?? '');
    const categoryId = String(req.query.category ?? '');
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
    const pageSize = Math.min(API_PAGE_SIZE_MAX, Math.max(1, parseInt(String(req.query.pageSize ?? String(API_PAGE_SIZE_DEFAULT)), 10) || API_PAGE_SIZE_DEFAULT));
    const date = String(req.query.date ?? new Date().toISOString().slice(0, 10));
    const search = String(req.query.search ?? '').trim().toLowerCase();
    const forceRefresh = req.query.forceRefresh === 'true';

    const topic = config.topics.find((t) => t.id === topicId);
    if (!topic) {
      res.status(404).json({ code: 'NOT_FOUND', message: '主题不存在' });
      return;
    }

    if (!categoryId) {
      res.status(400).json({ code: 'INVALID_PARAMS', message: '缺少 category 参数' });
      return;
    }

    const category = topic.categories.find((c) => c.id === categoryId);
    if (!category) {
      res.status(404).json({ code: 'NOT_FOUND', message: '分类不存在' });
      return;
    }

    let items: INewsItem[] | null = null;
    let cached = false;

    if (!forceRefresh) {
      items = cache.get(topicId, categoryId, date);
      if (items !== null) {
        cached = true;
      }
    }

    if (items === null) {
      items = await deepseek.generateNews(topic, category, date, config.model);
      cache.set(topicId, categoryId, date, items);
    }

    // Apply search filter
    let filtered = items;
    if (search) {
      filtered = items.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          item.summary.toLowerCase().includes(search) ||
          item.source.toLowerCase().includes(search)
      );
    }

    // Paginate
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    res.json({
      data: paged,
      pagination: { page, pageSize, total, totalPages },
      meta: {
        cached,
        cachedAt: cached ? cache.getCachedAt(topicId, categoryId, date) ?? undefined : undefined,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
```

- [ ] **Step 2: Create packages/server/src/routes/settings.ts**

```ts
import { Router } from 'express';
import type { IAppConfig, IModelConfig, ITopicConfig } from '@ai-news/shared';
import { loadConfig, saveConfig } from '../config.js';

const router = Router();

// GET /api/settings
router.get('/', (_req, res) => {
  const config = loadConfig();
  const maskedKey = maskApiKey(config.model.apiKey);

  res.json({
    ...config,
    model: { ...config.model, apiKey: maskedKey },
  });
});

// PUT /api/settings/model
router.put('/model', (req, res) => {
  const config = loadConfig();
  const body = req.body as Partial<IModelConfig>;

  config.model = {
    provider: body.provider ?? config.model.provider,
    apiKey: body.apiKey ?? config.model.apiKey,
    baseURL: body.baseURL ?? config.model.baseURL,
    modelName: body.modelName ?? config.model.modelName,
  };

  saveConfig(config);
  res.json({ ...config.model, apiKey: maskApiKey(config.model.apiKey) });
});

// GET /api/settings/topics
router.get('/topics', (_req, res) => {
  const config = loadConfig();
  res.json(config.topics);
});

// PUT /api/settings/topics/:id
router.put('/topics/:id', (req, res) => {
  const config = loadConfig();
  const id = req.params.id!;
  const body = req.body as Partial<ITopicConfig>;
  const idx = config.topics.findIndex((t) => t.id === id);

  if (idx === -1) {
    res.status(404).json({ code: 'NOT_FOUND', message: '主题不存在' });
    return;
  }

  config.topics[idx] = {
    ...config.topics[idx]!,
    name: body.name ?? config.topics[idx]!.name,
    categories: body.categories ?? config.topics[idx]!.categories,
  };

  saveConfig(config);
  res.json(config.topics[idx]);
});

// POST /api/settings/topics
router.post('/topics', (req, res) => {
  const config = loadConfig();
  const body = req.body as ITopicConfig;

  if (!body.id || !body.name) {
    res.status(400).json({ code: 'INVALID_PARAMS', message: 'id 和 name 为必填字段' });
    return;
  }

  if (config.topics.find((t) => t.id === body.id)) {
    res.status(400).json({ code: 'INVALID_PARAMS', message: '主题 ID 已存在' });
    return;
  }

  const newTopic: ITopicConfig = {
    id: body.id,
    name: body.name,
    categories: body.categories ?? [],
  };

  config.topics.push(newTopic);
  saveConfig(config);
  res.status(201).json(newTopic);
});

// DELETE /api/settings/topics/:id
router.delete('/topics/:id', (req, res) => {
  const config = loadConfig();
  const id = req.params.id!;
  const idx = config.topics.findIndex((t) => t.id === id);

  if (idx === -1) {
    res.status(404).json({ code: 'NOT_FOUND', message: '主题不存在' });
    return;
  }

  config.topics.splice(idx, 1);
  saveConfig(config);
  res.status(204).send();
});

function maskApiKey(key: string): string {
  if (!key || key.length < 8) return '****';
  return key.slice(0, 4) + '*'.repeat(key.length - 8) + key.slice(-4);
}

export default router;
```

- [ ] **Step 3: Create packages/server/src/app.ts**

```ts
import express from 'express';
import cors from 'cors';
import newsRouter from './routes/news.js';
import settingsRouter from './routes/settings.js';
import { globalErrorHandler, rateLimiter } from './middleware/error.js';

export function createApp(): express.Application {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Routes
  app.use('/api/news', rateLimiter, newsRouter);
  app.use('/api/settings', settingsRouter);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Global error handler (must be last)
  app.use(globalErrorHandler);

  return app;
}
```

- [ ] **Step 4: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/server typecheck`

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add packages/server/src/app.ts packages/server/src/routes/ && git commit -m "feat: add express app and routes"
```

---

### Task 9: Server entry point / 服务端入口

**Files:**
- Create: `packages/server/src/index.ts`

- [ ] **Step 1: Create packages/server/src/index.ts**

```ts
import 'dotenv/config';
import { createApp } from './app.js';

const PORT = process.env['PORT'] ?? 3001;

const app = createApp();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

- [ ] **Step 2: Verify server starts**

Run: `cd /d/Desktop/test/ai-news-daily && timeout 5 pnpm dev:server 2>&1 || true`

Expected: "Server running on http://localhost:3001" in output.

- [ ] **Step 3: Commit**

```bash
git add packages/server/src/index.ts && git commit -m "feat: add server entry point"
```

---

### Task 10: Client scaffold / 前端脚手架

**Files:**
- Create: `packages/client/package.json`
- Create: `packages/client/tsconfig.json`
- Create: `packages/client/vite.config.ts`
- Create: `packages/client/index.html`
- Create: `packages/client/src/styles/index.css`

- [ ] **Step 1: Create packages/client/package.json**

```json
{
  "name": "@ai-news/client",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@ai-news/shared": "workspace:*",
    "@ant-design/icons": "^5.5.0",
    "antd": "^5.22.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.28.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.0",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.6.0",
    "vite": "^6.0.0"
  }
}
```

- [ ] **Step 2: Create packages/client/tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "jsx": "react-jsx",
    "outDir": "dist",
    "rootDir": "src",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "noEmit": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create packages/client/vite.config.ts**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
```

- [ ] **Step 4: Create packages/client/index.html**

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AI News Daily</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create packages/client/src/styles/index.css**

```css
@import "tailwindcss";
@config "../../tailwind.config.js";

@custom-variant dark (&:where(.dark, .dark *));
```

Actually, with Tailwind v4, the config approach is different. Let me use the v4 way:

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
```

- [ ] **Step 6: Install dependencies**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm install`

Expected: Client deps installed.

- [ ] **Step 7: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/client typecheck`

- [ ] **Step 8: Commit**

```bash
git add packages/client/package.json packages/client/tsconfig.json packages/client/vite.config.ts packages/client/index.html packages/client/src/styles/ pnpm-lock.yaml && git commit -m "feat: add client scaffold"
```

---

### Task 11: Client entry, App, ThemeContext, Router / 前端入口与应用壳

**Files:**
- Create: `packages/client/src/main.tsx`
- Create: `packages/client/src/App.tsx`
- Create: `packages/client/src/context/ThemeContext.tsx`
- Create: `packages/client/src/hooks/useDarkMode.ts`

- [ ] **Step 1: Create packages/client/src/context/ThemeContext.tsx**

```tsx
import { createContext, useState, useEffect, type ReactNode } from 'react';

type ThemeMode = 'light' | 'dark';

interface IThemeContext {
  mode: ThemeMode;
  toggle: () => void;
}

export const ThemeContext = createContext<IThemeContext>({
  mode: 'light',
  toggle: () => {},
});

function getInitialTheme(): ThemeMode {
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', mode);
  }, [mode]);

  const toggle = () => setMode((prev) => (prev === 'light' ? 'dark' : 'light'));

  return <ThemeContext.Provider value={{ mode, toggle }}>{children}</ThemeContext.Provider>;
}
```

- [ ] **Step 2: Create packages/client/src/hooks/useDarkMode.ts**

```ts
import { useContext } from 'react';
import { ThemeContext } from '../context/ThemeContext';

export function useDarkMode() {
  return useContext(ThemeContext);
}
```

- [ ] **Step 3: Create packages/client/src/App.tsx**

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ConfigProvider, theme as antTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { ThemeProvider, ThemeContext } from './context/ThemeContext';
import { NewsProvider } from './context/NewsContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Settings from './pages/Settings';
import { useContext } from 'react';

function AppInner() {
  const { mode } = useContext(ThemeContext);

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: mode === 'dark' ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
      }}
    >
      <NewsProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </NewsProvider>
    </ConfigProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}
```

- [ ] **Step 4: Create packages/client/src/main.tsx**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 5: Verify type check**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm --filter @ai-news/client typecheck`

Expected: No errors (may need to create stub files if referenced components don't exist yet — just make sure App.tsx compiles against existing code).

Wait, App.tsx imports Layout, Home, Settings, NewsContext which don't exist yet. I should note this — the typecheck will fail. Let me adjust: create minimal stubs first, or restructure so the typecheck happens after these are created.

Actually, better approach: create all files first (Tasks 11-19), then verify. Or create stubs inline. Let me add stub creation steps so each task can typecheck independently.

Hmm, this makes the plan complex. The better approach for the plan is: create all the files, then typecheck at the end. Or use `// @ts-expect-error` comments.

Let me restructure: in each task, after creating files, the commit step notes that full typecheck happens in the integration task. That's more practical.

Let me adjust the steps.

- [ ] **Step 5: Commit**

```bash
git add packages/client/src/main.tsx packages/client/src/App.tsx packages/client/src/context/ThemeContext.tsx packages/client/src/hooks/useDarkMode.ts && git commit -m "feat: add client entry, app shell, theme context"
```

---

### Task 12: API client + NewsContext / API 客户端 + 新闻状态

**Files:**
- Create: `packages/client/src/api/client.ts`
- Create: `packages/client/src/context/NewsContext.tsx`
- Create: `packages/client/src/hooks/useNews.ts`

- [ ] **Step 1: Create packages/client/src/api/client.ts**

```ts
import type { IApiError } from '@ai-news/shared';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
  }

  async get<T>(path: string, params?: Record<string, string | number | boolean>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      });
    }

    const res = await fetch(url.toString());
    if (!res.ok) {
      const body = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw body;
    }
    return res.json() as Promise<T>;
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw err;
    }
    return res.json() as Promise<T>;
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw err;
    }
    return res.json() as Promise<T>;
  }

  async del(path: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}${path}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({ code: 'NETWORK_ERROR', message: '网络请求失败' }))) as IApiError;
      throw err;
    }
  }
}

export const api = new ApiClient();
```

- [ ] **Step 2: Create packages/client/src/context/NewsContext.tsx**

```tsx
import { createContext, useReducer, type ReactNode, type Dispatch } from 'react';
import type { INewsItem, ICategory, ITopicConfig, IPagination, IApiError } from '@ai-news/shared';

// State
export interface NewsState {
  items: INewsItem[];
  selectedItem: INewsItem | null;
  currentTopicId: string;
  currentCategoryId: string;
  search: string;
  date: string;
  page: number;
  pagination: IPagination | null;
  loading: 'idle' | 'loading' | 'loadingMore' | 'success' | 'error';
  error: IApiError | null;
  topics: ITopicConfig[];
  categories: ICategory[];
  detailOpen: boolean;
}

const initialState: NewsState = {
  items: [],
  selectedItem: null,
  currentTopicId: 'ai-dev',
  currentCategoryId: 'llm',
  search: '',
  date: new Date().toISOString().slice(0, 10),
  page: 1,
  pagination: null,
  loading: 'idle',
  error: null,
  topics: [],
  categories: [],
  detailOpen: false,
};

// Actions
type NewsAction =
  | { type: 'SET_TOPIC'; topicId: string }
  | { type: 'SET_CATEGORY'; categoryId: string }
  | { type: 'SET_DATE'; date: string }
  | { type: 'SET_SEARCH'; search: string }
  | { type: 'SET_TOPICS'; topics: ITopicConfig[] }
  | { type: 'SET_CATEGORIES'; categories: ICategory[] }
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; items: INewsItem[]; pagination: IPagination }
  | { type: 'FETCH_ERROR'; error: IApiError }
  | { type: 'LOAD_MORE_START' }
  | { type: 'LOAD_MORE_SUCCESS'; items: INewsItem[]; pagination: IPagination }
  | { type: 'LOAD_MORE_ERROR'; error: IApiError }
  | { type: 'SELECT_ITEM'; item: INewsItem }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'RESET_PAGE' };

function newsReducer(state: NewsState, action: NewsAction): NewsState {
  switch (action.type) {
    case 'SET_TOPIC':
      return { ...state, currentTopicId: action.topicId, page: 1, items: [] };
    case 'SET_CATEGORY':
      return { ...state, currentCategoryId: action.categoryId, page: 1, items: [] };
    case 'SET_DATE':
      return { ...state, date: action.date, page: 1, items: [] };
    case 'SET_SEARCH':
      return { ...state, search: action.search, page: 1, items: [] };
    case 'SET_TOPICS':
      return { ...state, topics: action.topics };
    case 'SET_CATEGORIES':
      return { ...state, categories: action.categories };
    case 'FETCH_START':
      return { ...state, loading: 'loading', error: null };
    case 'FETCH_SUCCESS':
      return { ...state, loading: 'success', items: action.items, pagination: action.pagination };
    case 'FETCH_ERROR':
      return { ...state, loading: 'error', error: action.error, items: [] };
    case 'LOAD_MORE_START':
      return { ...state, loading: 'loadingMore' };
    case 'LOAD_MORE_SUCCESS':
      return { ...state, loading: 'success', items: [...state.items, ...action.items], pagination: action.pagination, page: state.page + 1 };
    case 'LOAD_MORE_ERROR':
      return { ...state, loading: 'error', error: action.error };
    case 'SELECT_ITEM':
      return { ...state, selectedItem: action.item, detailOpen: true };
    case 'CLEAR_SELECTION':
      return { ...state, selectedItem: null, detailOpen: false };
    case 'RESET_PAGE':
      return { ...state, page: 1 };
    default:
      return state;
  }
}

export const NewsStateContext = createContext<NewsState>(initialState);
export const NewsDispatchContext = createContext<Dispatch<NewsAction>>(() => {});

export function NewsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(newsReducer, initialState);

  return (
    <NewsStateContext.Provider value={state}>
      <NewsDispatchContext.Provider value={dispatch}>
        {children}
      </NewsDispatchContext.Provider>
    </NewsStateContext.Provider>
  );
}
```

- [ ] **Step 3: Create packages/client/src/hooks/useNews.ts**

```ts
import { useContext, useCallback } from 'react';
import { NewsStateContext, NewsDispatchContext } from '../context/NewsContext';
import { api } from '../api/client';
import type { IApiResponse, INewsItem, ITopicConfig, ICategory } from '@ai-news/shared';

export function useNews() {
  const state = useContext(NewsStateContext);
  const dispatch = useContext(NewsDispatchContext);

  const fetchTopics = useCallback(async () => {
    try {
      const topics = await api.get<ITopicConfig[]>('/api/news/topics');
      dispatch({ type: 'SET_TOPICS', topics });
      return topics;
    } catch {
      // topics fetch failure is non-critical
    }
  }, [dispatch]);

  const fetchCategories = useCallback(async (topicId: string) => {
    try {
      const categories = await api.get<ICategory[]>(`/api/news/categories?topic=${topicId}`);
      dispatch({ type: 'SET_CATEGORIES', categories });
      return categories;
    } catch {
      // categories fetch failure is non-critical
    }
  }, [dispatch]);

  const fetchNews = useCallback(async (params: {
    topicId: string;
    categoryId: string;
    date: string;
    search: string;
    page: number;
    forceRefresh?: boolean;
  }) => {
    dispatch({ type: 'FETCH_START' });
    try {
      const res = await api.get<IApiResponse<INewsItem>>('/api/news', {
        topic: params.topicId,
        category: params.categoryId,
        date: params.date,
        search: params.search || undefined,
        page: params.page,
        pageSize: 10,
        forceRefresh: params.forceRefresh ?? false,
      });
      dispatch({ type: 'FETCH_SUCCESS', items: res.data, pagination: res.pagination });
    } catch (err) {
      dispatch({ type: 'FETCH_ERROR', error: err as { code: string; message: string } });
    }
  }, [dispatch]);

  const loadMore = useCallback(async () => {
    const nextPage = state.page + 1;
    if (state.pagination && nextPage > state.pagination.totalPages) return;

    dispatch({ type: 'LOAD_MORE_START' });
    try {
      const res = await api.get<IApiResponse<INewsItem>>('/api/news', {
        topic: state.currentTopicId,
        category: state.currentCategoryId,
        date: state.date,
        search: state.search || undefined,
        page: nextPage,
        pageSize: 10,
      });
      dispatch({ type: 'LOAD_MORE_SUCCESS', items: res.data, pagination: res.pagination });
    } catch (err) {
      dispatch({ type: 'LOAD_MORE_ERROR', error: err as { code: string; message: string } });
    }
  }, [state.page, state.pagination, state.currentTopicId, state.currentCategoryId, state.date, state.search, dispatch]);

  const selectItem = useCallback((item: INewsItem) => {
    dispatch({ type: 'SELECT_ITEM', item });
  }, [dispatch]);

  const clearSelection = useCallback(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, [dispatch]);

  const setTopic = useCallback((topicId: string) => {
    dispatch({ type: 'SET_TOPIC', topicId });
  }, [dispatch]);

  const setCategory = useCallback((categoryId: string) => {
    dispatch({ type: 'SET_CATEGORY', categoryId });
  }, [dispatch]);

  const setDate = useCallback((date: string) => {
    dispatch({ type: 'SET_DATE', date });
  }, [dispatch]);

  const setSearch = useCallback((search: string) => {
    dispatch({ type: 'SET_SEARCH', search });
  }, [dispatch]);

  return {
    ...state,
    fetchTopics,
    fetchCategories,
    fetchNews,
    loadMore,
    selectItem,
    clearSelection,
    setTopic,
    setCategory,
    setDate,
    setSearch,
  };
}
```

- [ ] **Step 4: Commit**

```bash
git add packages/client/src/api/ packages/client/src/context/NewsContext.tsx packages/client/src/hooks/useNews.ts && git commit -m "feat: add API client and news state management"
```

---

### Task 13: State components / 状态组件 (Loading, Empty, Error)

**Files:**
- Create: `packages/client/src/components/LoadingSkeleton.tsx`
- Create: `packages/client/src/components/EmptyState.tsx`
- Create: `packages/client/src/components/ErrorState.tsx`

- [ ] **Step 1: Create packages/client/src/components/LoadingSkeleton.tsx**

```tsx
import { Card, Skeleton } from 'antd';

export default function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <Skeleton active paragraph={{ rows: 3 }} />
        </Card>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create packages/client/src/components/EmptyState.tsx**

```tsx
import { Empty } from 'antd';

interface EmptyStateProps {
  message?: string;
}

export default function EmptyState({ message = '没有找到相关新闻' }: EmptyStateProps) {
  return (
    <div className="flex justify-center items-center py-16">
      <Empty description={message} />
    </div>
  );
}
```

- [ ] **Step 3: Create packages/client/src/components/ErrorState.tsx**

```tsx
import { Button, Result } from 'antd';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorState({ message = '加载失败', onRetry }: ErrorStateProps) {
  return (
    <Result
      status="error"
      title="出错了"
      subTitle={message}
      extra={
        onRetry && (
          <Button type="primary" onClick={onRetry}>
            重试
          </Button>
        )
      }
    />
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add packages/client/src/components/LoadingSkeleton.tsx packages/client/src/components/EmptyState.tsx packages/client/src/components/ErrorState.tsx && git commit -m "feat: add loading, empty, and error state components"
```

---

### Task 14: Layout + ThemeToggle / 布局 + 主题切换

**Files:**
- Create: `packages/client/src/components/Layout.tsx`
- Create: `packages/client/src/components/ThemeToggle.tsx`

- [ ] **Step 1: Create packages/client/src/components/ThemeToggle.tsx**

```tsx
import { Button } from 'antd';
import { SunOutlined, MoonOutlined } from '@ant-design/icons';
import { useDarkMode } from '../hooks/useDarkMode';

export default function ThemeToggle() {
  const { mode, toggle } = useDarkMode();

  return (
    <Button
      type="text"
      icon={mode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
      onClick={toggle}
      title={mode === 'dark' ? '切换亮色模式' : '切换暗色模式'}
    />
  );
}
```

- [ ] **Step 2: Create packages/client/src/components/Layout.tsx**

```tsx
import { type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button, Layout as AntLayout } from 'antd';
import { SettingOutlined, HomeOutlined } from '@ant-design/icons';
import ThemeToggle from './ThemeToggle';

const { Header, Content, Footer } = AntLayout;

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AntLayout className="min-h-screen">
      <Header className="flex items-center justify-between px-6 sticky top-0 z-10 bg-white dark:bg-gray-900 shadow-sm">
        <div className="flex items-center gap-4">
          <h1
            className="text-lg font-bold m-0 cursor-pointer text-gray-900 dark:text-white"
            onClick={() => navigate('/')}
          >
            AI News Daily
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {location.pathname === '/settings' ? (
            <Button type="text" icon={<HomeOutlined />} onClick={() => navigate('/')}>
              首页
            </Button>
          ) : (
            <Button type="text" icon={<SettingOutlined />} onClick={() => navigate('/settings')}>
              设置
            </Button>
          )}
          <ThemeToggle />
        </div>
      </Header>
      <Content className="p-6 max-w-4xl mx-auto w-full">
        {children}
      </Content>
      <Footer className="text-center text-gray-400">
        AI News Daily © {new Date().getFullYear()}
      </Footer>
    </AntLayout>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/client/src/components/Layout.tsx packages/client/src/components/ThemeToggle.tsx && git commit -m "feat: add layout and theme toggle"
```

---

### Task 15: SearchBar + TimeFilter + CategoryTabs / 搜索 + 时间筛选 + 分类标签

**Files:**
- Create: `packages/client/src/components/SearchBar.tsx`
- Create: `packages/client/src/components/TimeFilter.tsx`
- Create: `packages/client/src/components/CategoryTabs.tsx`

- [ ] **Step 1: Create packages/client/src/components/SearchBar.tsx**

```tsx
import { Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNews } from '../hooks/useNews';
import { useEffect, useState } from 'react';

export default function SearchBar() {
  const { search, setSearch } = useNews();
  const [value, setValue] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (value !== search) {
        setSearch(value);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [value, search, setSearch]);

  return (
    <Input
      placeholder="搜索新闻..."
      prefix={<SearchOutlined />}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      allowClear
      className="w-full max-w-md"
    />
  );
}
```

- [ ] **Step 2: Create packages/client/src/components/TimeFilter.tsx**

```tsx
import { DatePicker, Button, Space } from 'antd';
import dayjs from 'dayjs';  // comes with antd
import { useNews } from '../hooks/useNews';

export default function TimeFilter() {
  const { date, setDate } = useNews();
  const today = dayjs().format('YYYY-MM-DD');
  const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

  return (
    <Space>
      <Button
        size="small"
        type={date === today ? 'primary' : 'default'}
        onClick={() => setDate(today)}
      >
        今天
      </Button>
      <Button
        size="small"
        type={date === yesterday ? 'primary' : 'default'}
        onClick={() => setDate(yesterday)}
      >
        昨天
      </Button>
      <DatePicker
        size="small"
        value={dayjs(date)}
        onChange={(d) => d && setDate(d.format('YYYY-MM-DD'))}
        allowClear={false}
      />
    </Space>
  );
}
```

- [ ] **Step 3: Create packages/client/src/components/CategoryTabs.tsx**

```tsx
import { Tabs } from 'antd';
import { useNews } from '../hooks/useNews';
import { useEffect } from 'react';

export default function CategoryTabs() {
  const {
    currentTopicId,
    currentCategoryId,
    categories,
    setCategory,
    fetchCategories,
  } = useNews();

  useEffect(() => {
    fetchCategories(currentTopicId);
  }, [currentTopicId, fetchCategories]);

  const items = categories.map((cat) => ({
    key: cat.id,
    label: cat.name,
  }));

  return (
    <Tabs
      activeKey={currentCategoryId}
      onChange={setCategory}
      items={items}
      className="mb-4"
    />
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add packages/client/src/components/SearchBar.tsx packages/client/src/components/TimeFilter.tsx packages/client/src/components/CategoryTabs.tsx && git commit -m "feat: add search bar, time filter, and category tabs"
```

---

### Task 16: NewsCard + NewsDetail / 新闻卡片 + 详情

**Files:**
- Create: `packages/client/src/components/NewsCard.tsx`
- Create: `packages/client/src/components/NewsDetail.tsx`

- [ ] **Step 1: Create packages/client/src/components/NewsCard.tsx**

```tsx
import { Card, Tag, Typography, Space } from 'antd';
import { ClockCircleOutlined, LinkOutlined } from '@ant-design/icons';
import type { INewsItem } from '@ai-news/shared';

const { Text, Paragraph } = Typography;

interface NewsCardProps {
  item: INewsItem;
  onClick: () => void;
}

export default function NewsCard({ item, onClick }: NewsCardProps) {
  return (
    <Card
      hoverable
      onClick={onClick}
      className="mb-3"
      title={
        <Text strong className="text-base">
          {item.title}
        </Text>
      }
      extra={
        item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            <LinkOutlined />
          </a>
        )
      }
    >
      <Paragraph ellipsis={{ rows: 2 }} className="text-gray-500 dark:text-gray-400 mb-2">
        {item.summary}
      </Paragraph>
      <Space wrap size="small">
        <Tag color="blue">{item.source}</Tag>
        <Text type="secondary" className="text-xs">
          <ClockCircleOutlined className="mr-1" />
          {new Date(item.publishedAt).toLocaleString('zh-CN')}
        </Text>
      </Space>
    </Card>
  );
}
```

- [ ] **Step 2: Create packages/client/src/components/NewsDetail.tsx**

```tsx
import { Drawer, Tag, Typography, Space } from 'antd';
import { ClockCircleOutlined, LinkOutlined } from '@ant-design/icons';
import { useNews } from '../hooks/useNews';

const { Title, Paragraph, Text } = Typography;

export default function NewsDetail() {
  const { selectedItem, detailOpen, clearSelection } = useNews();

  if (!selectedItem) return null;

  return (
    <Drawer
      title={selectedItem.title}
      open={detailOpen}
      onClose={clearSelection}
      width={640}
      placement="right"
    >
      <Space wrap size="small" className="mb-4">
        <Tag color="blue">{selectedItem.source}</Tag>
        <Text type="secondary">
          <ClockCircleOutlined className="mr-1" />
          {new Date(selectedItem.publishedAt).toLocaleString('zh-CN')}
        </Text>
      </Space>

      <Paragraph className="text-gray-500 dark:text-gray-400 mb-4 italic">
        {selectedItem.summary}
      </Paragraph>

      <div className="prose dark:prose-invert max-w-none">
        <Paragraph>{selectedItem.content}</Paragraph>
      </div>

      {selectedItem.url && (
        <a
          href={selectedItem.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block"
        >
          <LinkOutlined className="mr-1" />
          查看原文
        </a>
      )}
    </Drawer>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/client/src/components/NewsCard.tsx packages/client/src/components/NewsDetail.tsx && git commit -m "feat: add news card and detail drawer"
```

---

### Task 17: NewsList + useInfiniteScroll / 新闻列表 + 无限滚动

**Files:**
- Create: `packages/client/src/hooks/useInfiniteScroll.ts`
- Create: `packages/client/src/components/NewsList.tsx`

- [ ] **Step 1: Create packages/client/src/hooks/useInfiniteScroll.ts**

```ts
import { useRef, useEffect, useCallback } from 'react';

export function useInfiniteScroll(loadMore: () => void, hasMore: boolean, loading: boolean) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry?.isIntersecting && hasMore && !loading) {
        loadMore();
      }
    },
    [loadMore, hasMore, loading]
  );

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(handleObserver, {
      rootMargin: '200px',
    });
    observer.observe(node);

    return () => observer.disconnect();
  }, [handleObserver]);

  return { sentinelRef };
}
```

- [ ] **Step 2: Create packages/client/src/components/NewsList.tsx**

```tsx
import { Spin } from 'antd';
import { useNews } from '../hooks/useNews';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import NewsCard from './NewsCard';
import LoadingSkeleton from './LoadingSkeleton';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

export default function NewsList() {
  const { items, loading, pagination, error, selectItem, fetchNews, loadMore, currentTopicId, currentCategoryId, date, search } = useNews();

  const hasMore = pagination ? pagination.page < pagination.totalPages : false;
  const { sentinelRef } = useInfiniteScroll(loadMore, hasMore, loading === 'loadingMore');

  if (loading === 'loading') {
    return <LoadingSkeleton />;
  }

  if (loading === 'error' && items.length === 0) {
    return (
      <ErrorState
        message={error?.message ?? '加载失败'}
        onRetry={() => fetchNews({ topicId: currentTopicId, categoryId: currentCategoryId, date, search, page: 1 })}
      />
    );
  }

  if (loading === 'success' && items.length === 0) {
    return <EmptyState />;
  }

  return (
    <div>
      {items.map((item) => (
        <NewsCard key={item.id} item={item} onClick={() => selectItem(item)} />
      ))}
      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          {loading === 'loadingMore' && <Spin />}
        </div>
      )}
      {!hasMore && items.length > 0 && (
        <div className="text-center text-gray-400 py-4">已加载全部新闻</div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add packages/client/src/hooks/useInfiniteScroll.ts packages/client/src/components/NewsList.tsx && git commit -m "feat: add infinite scroll hook and news list"
```

---

### Task 18: Home page / 首页

**Files:**
- Create: `packages/client/src/pages/Home.tsx`

- [ ] **Step 1: Create packages/client/src/pages/Home.tsx**

```tsx
import { useEffect, useCallback } from 'react';
import { Row, Col, Space, Button, Select } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { useNews } from '../hooks/useNews';
import SearchBar from '../components/SearchBar';
import TimeFilter from '../components/TimeFilter';
import CategoryTabs from '../components/CategoryTabs';
import NewsList from '../components/NewsList';
import NewsDetail from '../components/NewsDetail';

export default function Home() {
  const {
    currentTopicId,
    currentCategoryId,
    date,
    search,
    page,
    topics,
    setTopic,
    fetchNews,
    fetchTopics,
  } = useNews();

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  const doFetch = useCallback(
    (forceRefresh = false) => {
      fetchNews({ topicId: currentTopicId, categoryId: currentCategoryId, date, search, page, forceRefresh });
    },
    [currentTopicId, currentCategoryId, date, search, page, fetchNews]
  );

  useEffect(() => {
    if (currentCategoryId) {
      doFetch();
    }
  }, [currentTopicId, currentCategoryId, date, search]);

  const handleRefresh = () => doFetch(true);

  const handleTopicChange = (value: string) => {
    setTopic(value);
  };

  return (
    <div>
      <Row gutter={[16, 16]} className="mb-4" align="middle">
        <Col xs={24} sm={6}>
          <Select
            value={currentTopicId}
            onChange={handleTopicChange}
            options={topics.map((t) => ({ value: t.id, label: t.name }))}
            className="w-full"
            placeholder="选择主题"
          />
        </Col>
        <Col xs={24} sm={8}>
          <SearchBar />
        </Col>
        <Col xs={24} sm={6}>
          <TimeFilter />
        </Col>
        <Col xs={24} sm={4} className="text-right">
          <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
            刷新
          </Button>
        </Col>
      </Row>

      <CategoryTabs />

      <NewsList />

      <NewsDetail />
    </div>
  );
}
```

Note: The `useEffect` that triggers on `search` change will fire on every keystroke (since SearchBar debounces updates via `setSearch`). This is intentional — the effect will only re-fetch when `search` actually changes (after the 500ms debounce).

- [ ] **Step 2: Commit**

```bash
git add packages/client/src/pages/Home.tsx && git commit -m "feat: add home page"
```

---

### Task 19: Settings page / 设置页面 (ModelSettings + TopicManager)

**Files:**
- Create: `packages/client/src/pages/Settings.tsx`

- [ ] **Step 1: Create packages/client/src/pages/Settings.tsx**

```tsx
import { useState, useEffect } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Select,
  Divider,
  List,
  Modal,
  Space,
  message,
  Popconfirm,
  type FormProps,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { IModelConfig, ITopicConfig, ICategory, IAppConfig } from '@ai-news/shared';
import { api } from '../api/client';

// === ModelSettings ===
function ModelSettings() {
  const [form] = Form.useForm<IModelConfig>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<IAppConfig>('/api/settings').then((config) => {
      form.setFieldsValue(config.model);
    });
  }, [form]);

  const onFinish: FormProps<IModelConfig>['onFinish'] = async (values) => {
    setLoading(true);
    try {
      await api.put('/api/settings/model', values);
      message.success('模型配置已更新');
    } catch {
      message.error('更新失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="模型配置" className="mb-4">
      <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ provider: 'deepseek', baseURL: 'https://api.deepseek.com/v1', modelName: 'deepseek-v4-pro', apiKey: '' }}>
        <Form.Item name="provider" label="Provider">
          <Input />
        </Form.Item>
        <Form.Item name="apiKey" label="API Key">
          <Input.Password placeholder="sk-..." />
        </Form.Item>
        <Form.Item name="baseURL" label="Base URL">
          <Input />
        </Form.Item>
        <Form.Item name="modelName" label="Model Name">
          <Input />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            保存
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}

// === TopicManager ===
function TopicManager() {
  const [topics, setTopics] = useState<ITopicConfig[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<ITopicConfig | null>(null);
  const [form] = Form.useForm<{ id: string; name: string }>();

  const fetchTopics = async () => {
    const data = await api.get<ITopicConfig[]>('/api/settings/topics');
    setTopics(data);
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  const openCreate = () => {
    setEditingTopic(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (topic: ITopicConfig) => {
    setEditingTopic(topic);
    form.setFieldsValue({ id: topic.id, name: topic.name });
    setModalOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    try {
      if (editingTopic) {
        await api.put(`/api/settings/topics/${editingTopic.id}`, values);
        message.success('主题已更新');
      } else {
        await api.post('/api/settings/topics', { ...values, categories: [] });
        message.success('主题已创建');
      }
      setModalOpen(false);
      fetchTopics();
    } catch {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/api/settings/topics/${id}`);
      message.success('主题已删除');
      fetchTopics();
    } catch {
      message.error('删除失败');
    }
  };

  return (
    <Card
      title="主题管理"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增主题</Button>}
    >
      <List
        dataSource={topics}
        renderItem={(topic) => (
          <List.Item
            actions={[
              <Button key="edit" type="text" icon={<EditOutlined />} onClick={() => openEdit(topic)} />,
              <Popconfirm key="delete" title="确定删除此主题？" onConfirm={() => handleDelete(topic.id)}>
                <Button type="text" danger icon={<DeleteOutlined />} />
              </Popconfirm>,
            ]}
          >
            <List.Item.Meta
              title={topic.name}
              description={`${topic.categories.length} 个分类 · ID: ${topic.id}`}
            />
          </List.Item>
        )}
      />

      <Modal
        title={editingTopic ? '编辑主题' : '新增主题'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="id" label="ID" rules={[{ required: true, message: '请输入 ID' }]}>
            <Input disabled={!!editingTopic} placeholder="ai-dev" />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="AI 开发" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}

// === Settings page ===
export default function Settings() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">设置</h2>
      <ModelSettings />
      <TopicManager />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/client/src/pages/Settings.tsx && git commit -m "feat: add settings page with model and topic management"
```

---

### Task 20: Integration / 集成验证 — verify full dev flow

- [ ] **Step 1: Install all dependencies**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm install`

Expected: All packages installed.

- [ ] **Step 2: Typecheck all packages**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm typecheck`

Expected: No type errors across all packages.

- [ ] **Step 3: Start the dev server**

Run: `cd /d/Desktop/test/ai-news-daily && pnpm dev`

Expected: Server on :3001, Vite on :5173. Open `http://localhost:5173` and verify:
- Home page loads with topic selector, category tabs, search bar, time filter
- News list renders (or shows loading/empty state if no API key set)
- Dark mode toggle works
- Navigate to `/settings` — model config form and topic list render
- Layout header navigation works between Home and Settings

- [ ] **Step 4: Commit (if any final fixes needed)**

```bash
git add -A && git commit -m "chore: integration fixes"
```

Otherwise skip this commit — the full app should be working from the previous commits.

---

## Summary

20 个任务，每个独立带提交。构建顺序 / 20 tasks, each self-contained with commit. Build order:
根配置 root config → 共享类型 shared types → 服务端 server（配置 config → 缓存 cache → deepseek → 中间件 middleware → 路由 routes → 入口 entry）→ 前端 client（脚手架 scaffold → 入口 entry → API client → context → 状态组件 state components → 布局 layout → 搜索/筛选/标签 search/filter/tabs → 卡片 cards → 列表 list → 页面 pages → 集成 integration）。
