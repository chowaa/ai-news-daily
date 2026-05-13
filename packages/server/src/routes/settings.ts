import { Router } from 'express';
import OpenAI from 'openai';
import type { IAppConfig, IModelConfig, ITopicConfig } from '@ai-news/shared';
import { loadConfig, saveConfig } from '../config.js';
import { logger } from '../utils/logger.js';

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

// POST /api/settings/test-model
router.post('/test-model', async (req, res) => {
  const config = loadConfig();
  const body = req.body as Partial<IModelConfig>;

  // Use provided values or fall back to saved config
  const apiKey = body.apiKey?.includes('*') ? config.model.apiKey : (body.apiKey ?? config.model.apiKey);
  const baseURL = body.baseURL ?? config.model.baseURL;
  const modelName = body.modelName ?? config.model.modelName;

  if (!apiKey) {
    res.status(400).json({ code: 'INVALID_PARAMS', message: '请先填写 API Key' });
    return;
  }

  try {
    logger.info(`[测试连接] 正在测试 | model=${modelName} baseURL=${baseURL}`);
    const client = new OpenAI({ apiKey, baseURL, timeout: 30000 });
    const response = await client.chat.completions.create({
      model: modelName,
      messages: [{ role: 'user', content: 'say ok' }],
      max_tokens: 50,
      temperature: 0,
    });

    const choice = response.choices[0];
    const messageRaw = choice?.message as unknown as Record<string, unknown> | undefined;
    const reply = (messageRaw?.content as string) ?? '';
    const reasoningContent = (messageRaw?.reasoning_content as string) ?? '';
    const finishReason = choice?.finish_reason ?? 'unknown';
    logger.info(`[测试连接] finish_reason=${finishReason} content_length=${reply.length} reasoning_length=${reasoningContent.length} content="${reply.slice(0, 100)}"`);
    logger.info(`[测试连接] message keys: ${messageRaw ? Object.keys(messageRaw).join(', ') : 'N/A'}`);

    const actualReply = reply.trim() || reasoningContent.trim();
    if (actualReply.length > 0) {
      logger.success(`[测试连接] 成功 | 回复="${actualReply.slice(0, 100)}"`);
      res.json({ success: true, message: `连接成功，模型回复: ${actualReply.slice(0, 200)}` });
    } else {
      logger.error(`[测试连接] 模型返回空内容 | finish_reason=${finishReason}`);
      res.status(502).json({ code: 'DEEPSEEK_API_ERROR', message: '模型返回空响应，请检查模型名称和 API Key 是否正确' });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : '未知错误';
    logger.error(`[测试连接] 失败 | ${message}`);
    res.status(503).json({ code: 'DEEPSEEK_API_ERROR', message: `连接失败: ${message}` });
  }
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
