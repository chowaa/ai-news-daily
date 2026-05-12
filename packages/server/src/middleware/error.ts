import type { Request, Response, NextFunction } from 'express';
import type { IApiError } from '@ai-news/shared';

const rateMap = new Map<string, number>();
const RATE_WINDOW_MS = 60_000;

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

  res.status(status).json({
    code,
    message: messageMap[code] ?? messageMap['INTERNAL_ERROR'],
  } satisfies IApiError);
}
