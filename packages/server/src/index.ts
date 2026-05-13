import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './services/db.js';
import { warmUp, hasTodayNews } from './services/news-service.js';
import { startScheduler } from './services/scheduler.js';
import { getMongoUri, getPort } from './config.js';
import { logger } from './utils/logger.js';

async function main(): Promise<void> {
  const mongoUri = getMongoUri();
  const port = getPort();

  // 1. Connect to MongoDB
  try {
    await connectDB(mongoUri);
  } catch {
    logger.error('[启动] MongoDB 连接失败，请确认 MongoDB 已启动');
    process.exit(1);
  }

  const app = createApp();

  // 2. Start HTTP server (don't wait for warm-up)
  app.listen(port, () => {
    logger.success(`[启动] 服务运行在 http://localhost:${port}`);
  });

  // 3. Start scheduler (daily refresh at 8:00)
  startScheduler();

  // 4. Warm-up: generate today's news if not already present
  const hasToday = await hasTodayNews();
  if (!hasToday) {
    logger.info('[启动] 今日新闻尚未生成，开始预热...');
    warmUp().catch((err) => {
      logger.error(`[启动] 预热失败: ${err instanceof Error ? err.message : String(err)}`);
    });
  } else {
    logger.success('[启动] 今日新闻已就绪，跳过预热');
  }
}

main();
