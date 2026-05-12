import { Router } from 'express';
import type { IAppConfig, IModelConfig, ITopicConfig } from '@ai-news/shared';
import { loadConfig, saveConfig } from '../config.js';

const router: Router = Router();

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
