import { Router } from 'express';
import { API_PAGE_SIZE_DEFAULT, API_PAGE_SIZE_MAX, type INewsItem } from '@ai-news/shared';
import { loadConfig } from '../config.js';
import { JsonCacheService } from '../services/cache.js';
import { DeepSeekService } from '../services/deepseek.js';

const router: Router = Router();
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
