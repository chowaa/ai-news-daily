import { Router } from 'express';
import { API_PAGE_SIZE_DEFAULT, API_PAGE_SIZE_MAX, type INewsItem } from '@ai-news/shared';
import { loadConfig } from '../config.js';
import { getNews, generateForCategory, getGenStatus, getNewsById as getNewsByIdFromDb } from '../services/news-service.js';
import { logger } from '../utils/logger.js';

const router: Router = Router();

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

// POST /api/news/generate — trigger background generation
router.post('/generate', async (req, res, next) => {
  try {
    const config = loadConfig();
    const topicId = String(req.body.topicId ?? config.topics[0]?.id ?? '');
    const categoryId = String(req.body.categoryId ?? '');
    const date = String(req.body.date ?? new Date().toISOString().slice(0, 10));

    const topic = config.topics.find((t) => t.id === topicId);
    if (!topic) {
      res.status(404).json({ code: 'NOT_FOUND', message: '主题不存在' });
      return;
    }

    const category = topic.categories.find((c) => c.id === categoryId);
    if (!category) {
      res.status(404).json({ code: 'NOT_FOUND', message: '分类不存在' });
      return;
    }

    const key = `${topicId}_${categoryId}_${date}`;
    logger.info(`[API] 触发后台生成 | key=${key}`);

    // Fire and forget — generate in background
    generateForCategory(topic, category, date, config.model).catch((err) => {
      logger.error(`[API] 后台生成失败 | key=${key} error=${err instanceof Error ? err.message : String(err)}`);
    });

    res.json({ status: 'started', key });
  } catch (err) {
    next(err);
  }
});

// GET /api/news/generate-status?topicId=...&categoryId=...&date=...
router.get('/generate-status', async (req, res) => {
  const config = loadConfig();
  const topicId = String(req.query.topicId ?? config.topics[0]?.id ?? '');
  const categoryId = String(req.query.categoryId ?? '');
  const date = String(req.query.date ?? new Date().toISOString().slice(0, 10));

  if (!categoryId) {
    res.status(400).json({ code: 'INVALID_PARAMS', message: '缺少 categoryId 参数' });
    return;
  }

  const status = await getGenStatus(topicId, categoryId, date);
  if (!status) {
    res.json({ status: 'idle' });
  } else {
    res.json(status);
  }
});

// GET /api/news/:id — must be after all fixed-path routes
router.get('/:id', async (req, res) => {
  const item = await getNewsByIdFromDb(req.params.id!);
  if (item) {
    res.json(item);
  } else {
    res.status(404).json({ code: 'NOT_FOUND', message: '新闻不存在' });
  }
});

// GET /api/news — always reads from DB, no blocking
router.get('/', async (req, res, next) => {
  try {
    const config = loadConfig();
    const topicId = String(req.query.topic ?? config.topics[0]?.id ?? '');
    const categoryId = String(req.query.category ?? '');
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
    const pageSize = Math.min(API_PAGE_SIZE_MAX, Math.max(1, parseInt(String(req.query.pageSize ?? String(API_PAGE_SIZE_DEFAULT)), 10) || API_PAGE_SIZE_DEFAULT));
    const date = String(req.query.date ?? new Date().toISOString().slice(0, 10));
    const search = String(req.query.search ?? '').trim().toLowerCase();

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

    // Always read from MongoDB — never blocks
    const { items, cachedAt } = await getNews(topicId, categoryId, date);
    const cached = items.length > 0;

    // Apply search filter
    let filtered = items;
    if (search) {
      filtered = items.filter(
        (item) =>
          item.title.toLowerCase().includes(search) ||
          item.summary.toLowerCase().includes(search) ||
          item.source.toLowerCase().includes(search),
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
        cachedAt: cachedAt ?? undefined,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
