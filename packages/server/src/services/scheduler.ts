import { refreshToday } from './news-service.js';
import { logger } from '../utils/logger.js';

let timer: ReturnType<typeof setInterval> | null = null;

export function startScheduler(): void {
  if (timer) return;

  // Check every minute if it's 08:00
  timer = setInterval(() => {
    const now = new Date();
    if (now.getHours() === 8 && now.getMinutes() === 0) {
      logger.info('[定时任务] 触发每日刷新 (08:00)');
      refreshToday().catch((err) => {
        logger.error(`[定时任务] 刷新失败: ${err instanceof Error ? err.message : String(err)}`);
      });
    }
  }, 60000);

  logger.info('[定时任务] 已启动，每天 08:00 自动刷新新闻');
}

export function stopScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
