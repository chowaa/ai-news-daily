import fs from 'node:fs';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { MODEL_GENERATE_LIMIT, type ICategory, type INewsItem, type ITopicConfig, type IModelConfig } from '@ai-news/shared';
import { NewsModel, GenStatusModel } from './db.js';
import { loadConfig } from '../config.js';
import { logger } from '../utils/logger.js';

const execAsync = promisify(exec);

function makeKey(topicId: string, categoryId: string, date: string): string {
  return `${topicId}_${categoryId}_${date}`;
}

// === READ (never blocks) ===

export async function getNews(
  topicId: string,
  categoryId: string,
  date: string,
): Promise<{ items: INewsItem[]; cachedAt: string | null }> {
  const docs = await NewsModel.find({ topicId, category: categoryId, date }).sort({ createdAt: -1 }).lean();
  if (docs.length > 0) {
    const items: INewsItem[] = docs.map((d) => ({
      id: d.id,
      title: d.title,
      summary: d.summary,
      content: d.content,
      category: d.category,
      source: d.source,
      url: d.url,
      publishedAt: d.publishedAt,
    }));
    const cachedAt = docs[0]?.createdAt?.toISOString() ?? null;
    return { items, cachedAt };
  }
  return { items: [], cachedAt: null };
}

// === GENERATE via local Claude Code CLI (has built-in WebSearch) ===

const inFlight = new Map<string, Promise<number>>();

export async function generateForCategory(
  topic: ITopicConfig,
  category: ICategory,
  date: string,
  modelConfig: IModelConfig,
): Promise<number> {
  const key = makeKey(topic.id, category.id, date);

  const existing = inFlight.get(key);
  if (existing) {
    logger.warn(`[NewsService] 生成已在进行中 | key=${key}`);
    return existing;
  }

  const promise = doGenerate(topic, category, date, modelConfig, key);
  inFlight.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlight.delete(key);
  }
}

async function doGenerate(
  topic: ITopicConfig,
  category: ICategory,
  date: string,
  _modelConfig: IModelConfig,
  key: string,
): Promise<number> {
  await GenStatusModel.findOneAndUpdate(
    { key },
    { topicId: topic.id, categoryId: category.id, date, status: 'generating', updatedAt: new Date(), error: null },
    { upsert: true },
  );

  logger.info(`[NewsService] 开始生成 | topic=${topic.name} category=${category.name} date=${date}`);

  try {
    const prompt = [
      `你是${topic.name}领域的日报编辑。请使用WebSearch工具搜索关于"${category.name}（${category.promptHint}）"的最新真实新闻（日期：${date}），然后整理为${MODEL_GENERATE_LIMIT}条JSON新闻简报。`,
      '',
      '要求：',
      '1. 必须先搜索再整理，每条新闻基于真实搜索结果',
      '2. title、source、url 必须来自搜索结果',
      '3. summary 100字内，content 300-500字',
      '4. source 填真实媒体/博客名，url 填原文链接',
      '5. 聚焦开发者视角：新工具、开源项目、论文、行业趋势',
      '',
      '只输出纯JSON数组，不要markdown代码块、不要解释：',
      '[{"title":"...","summary":"...","content":"...","source":"...","url":"https://..."}]',
    ].join('\n');

    // Escape the prompt for shell
    const escapedPrompt = prompt.replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/`/g, '\\`');
    const cmd = `claude --settings .claude/settings.local.json --permission-mode bypassPermissions -p "${escapedPrompt}" < /dev/null`;

    logger.info(`[NewsService] 调用本地 Claude Code | topic=${topic.name} category=${category.name}`);

    let stdout = '';
    let stderr = '';
    try {
      const result = await execAsync(cmd, {
        timeout: 180000,
        maxBuffer: 1024 * 1024,
        env: { ...process.env },
      });
      stdout = result.stdout;
      stderr = result.stderr;
    } catch (execErr) {
      const execError = execErr as { stdout?: string; stderr?: string; message?: string; code?: number };
      stdout = execError.stdout || '';
      stderr = execError.stderr || '';
      logger.error(`[NewsService] Claude Code 命令失败 | exitCode=${execError.code} stderr=${stderr.slice(0, 500)} stdout=${stdout.slice(0, 500)}`);
      saveDebugResponse(stdout || stderr || execError.message || '', category.id, date);
      throw Object.assign(new Error(`Claude Code 执行失败 (exit=${execError.code}): ${stderr.slice(0, 300)}`), { code: 'CLAUDE_API_ERROR' });
    }

    if (stderr) {
      logger.warn(`[NewsService] Claude Code stderr: ${stderr.slice(0, 200)}`);
    }

    const text = stdout.trim();
    if (!text) {
      logger.error('[NewsService] Claude Code 返回空内容');
      saveDebugResponse(`[EMPTY STDOUT]\nstderr: ${stderr}`, category.id, date);
      throw Object.assign(new Error('Claude Code 返回空内容'), { code: 'CLAUDE_API_ERROR' });
    }

    // Detect permission request responses
    if (text.includes('权限') && (text.includes('批准') || text.includes('授权'))) {
      logger.error(`[NewsService] Claude Code 权限被拒 | response=${text.slice(0, 200)}`);
      saveDebugResponse(text, category.id, date);
      throw Object.assign(new Error('Claude Code 权限不足，请检查 --dangerously-skip-permissions 配置'), { code: 'CLAUDE_PERMISSION_ERROR' });
    }

    logger.info(`[NewsService] 收到响应 | 内容长度=${text.length}`);

    const items = parseNewsResponse(text, category.id, date);

    const now = new Date();
    const docs = items.map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.summary,
      content: item.content,
      category: item.category,
      topicId: topic.id,
      date,
      source: item.source,
      url: item.url,
      publishedAt: item.publishedAt,
      createdAt: now,
    }));

    await NewsModel.deleteMany({ topicId: topic.id, category: category.id, date });
    await NewsModel.insertMany(docs);

    await GenStatusModel.findOneAndUpdate(
      { key },
      { status: 'done', itemsCount: items.length, updatedAt: new Date(), error: null },
      { upsert: true },
    );

    logger.success(`[NewsService] 生成完成 | key=${key} 条数=${items.length}`);
    const withUrl = items.filter((i) => i.url).length;
    logger.info(`[NewsService] 带真实URL的条目: ${withUrl}/${items.length}`);

    return items.length;
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logger.error(`[NewsService] 生成失败 | key=${key} error=${errMsg}`);

    await GenStatusModel.findOneAndUpdate(
      { key },
      { status: 'error', error: errMsg, updatedAt: new Date() },
      { upsert: true },
    );

    throw err;
  }
}

// === Warm-up & Refresh ===

export async function warmUp(): Promise<void> {
  const config = loadConfig();
  const today = new Date().toISOString().slice(0, 10);
  const tasks: Array<{ topic: ITopicConfig; category: ICategory }> = [];

  for (const topic of config.topics) {
    for (const category of topic.categories) {
      tasks.push({ topic, category });
    }
  }

  logger.info(`[预热] 开始为今天(${today})生成 ${tasks.length} 个分类的新闻...`);

  const results = await Promise.allSettled(
    tasks.map(({ topic, category }) =>
      generateForCategory(topic, category, today, config.model),
    ),
  );

  const succeeded = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').length;
  logger.success(`[预热] 完成 | 成功=${succeeded} 失败=${failed}`);
}

export async function refreshToday(): Promise<void> {
  logger.info('[定时刷新] 开始刷新今日新闻...');
  await warmUp();
}

export async function hasTodayNews(): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const count = await NewsModel.countDocuments({ date: today });
  return count > 0;
}

// === Generation Status ===

export async function getGenStatus(
  topicId: string,
  categoryId: string,
  date: string,
): Promise<{ status: string; itemsCount?: number; error?: string } | null> {
  const key = makeKey(topicId, categoryId, date);
  const doc = await GenStatusModel.findOne({ key }).lean();
  if (!doc) return null;
  return { status: doc.status, itemsCount: doc.itemsCount, error: doc.error };
}

// === Search by ID ===

export async function getNewsById(id: string): Promise<INewsItem | null> {
  const doc = await NewsModel.findOne({ id }).lean();
  if (!doc) return null;
  return {
    id: doc.id,
    title: doc.title,
    summary: doc.summary,
    content: doc.content,
    category: doc.category,
    source: doc.source,
    url: doc.url,
    publishedAt: doc.publishedAt,
  };
}

// === JSON Parse ===

function parseNewsResponse(raw: string, categoryId: string, date: string): INewsItem[] {
  let text = raw.trim();

  // Strip markdown code blocks
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlock) {
    text = codeBlock[1]!.trim();
    logger.info('[NewsService] 从 markdown 代码块中提取 JSON');
  }

  // Try direct parse
  let parsed: unknown[] = [];
  try {
    parsed = JSON.parse(text) as unknown[];
    logger.info('[NewsService] 直接 JSON.parse 成功');
  } catch {
    // Try to extract JSON array with regex
    logger.warn('[NewsService] 直接解析失败，尝试正则提取 JSON 数组...');
    const arrayMatch = text.match(/\[\s*\{[\s\S]*?\}\s*\]/);
    if (arrayMatch) {
      try {
        parsed = JSON.parse(arrayMatch[0]) as unknown[];
        logger.success('[NewsService] 正则提取 JSON 成功');
      } catch {
        parsed = tryFixAndParse(arrayMatch[0]);
      }
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      const objects = findAllJsonObjects(text);
      if (objects.length > 0) {
        parsed = objects;
        logger.success(`[NewsService] 提取到 ${objects.length} 个独立 JSON 对象`);
      }
    }
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    saveDebugResponse(raw, categoryId, date);
    throw Object.assign(new Error('Failed to parse AI response as JSON'), { code: 'DEEPSEEK_PARSE_ERROR' });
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
        source: typeof item.source === 'string' ? item.source : 'Unknown',
        url: typeof item.url === 'string' && item.url.startsWith('http') ? item.url : undefined,
        publishedAt: new Date().toISOString(),
      });
    } else {
      logger.warn(`[NewsService] 第${i}条校验失败 | keys=${Object.keys(item).join(',')}`);
    }
  }

  if (validItems.length < 3) {
    saveDebugResponse(raw, categoryId, date);
    throw Object.assign(
      new Error(`Only ${validItems.length} valid items parsed (minimum 3 required)`),
      { code: 'DEEPSEEK_PARSE_ERROR' },
    );
  }

  logger.success(`[NewsService] 解析完成 | 有效条目=${validItems.length}`);
  return validItems;
}

function tryFixAndParse(text: string): unknown[] {
  try {
    const fixed = text.replace(/,\s*}/g, '}').replace(/,\s*\]/g, ']').replace(/'/g, '"');
    return JSON.parse(fixed) as unknown[];
  } catch {
    return [];
  }
}

function findAllJsonObjects(text: string): unknown[] {
  const results: unknown[] = [];
  let depth = 0, start = -1, inString = false, escape = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\') { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;

    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start >= 0) {
        const candidate = text.slice(start, i + 1);
        if (candidate.includes('"title"')) {
          try { results.push(JSON.parse(candidate)); } catch { /* skip */ }
        }
        start = -1;
      }
    }
  }
  return results;
}

function saveDebugResponse(raw: string, categoryId: string, date: string): void {
  try {
    const dir = 'data/debug';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = `${dir}/${date}_${categoryId}_${Date.now()}.txt`;
    fs.writeFileSync(file, raw, 'utf-8');
    logger.info(`[NewsService] 原始响应已保存到 ${file}`);
  } catch { /* ignore */ }
}
