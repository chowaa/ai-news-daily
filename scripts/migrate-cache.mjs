import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cacheFile = path.resolve(__dirname, '..', 'data', 'cache', '2026-05-12.json');
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ai-news-daily';

async function migrate() {
  await mongoose.connect(MONGO_URI);

  const raw = readFileSync(cacheFile, 'utf-8');
  const cache = JSON.parse(raw);

  const NewsModel = mongoose.model('News', new mongoose.Schema({}, { strict: false, collection: 'news' }));
  const GenStatusModel = mongoose.model('GenerationStatus', new mongoose.Schema({}, { strict: false, collection: 'generationstatuses' }));

  let total = 0;

  for (const [topicId, topicData] of Object.entries(cache.topics)) {
    for (const [categoryId, categoryData] of Object.entries(topicData.categories)) {
      const items = categoryData.items;
      if (!items || items.length === 0) continue;

      // Delete old entries for this topic+category+date
      await NewsModel.deleteMany({ topicId, categoryId, date: cache.date });

      const now = new Date();
      const docs = items.map((item) => ({
        id: item.id,
        title: item.title,
        summary: item.summary,
        content: item.content,
        category: item.category,
        topicId,
        date: cache.date,
        source: item.source,
        url: item.url || null,
        publishedAt: item.publishedAt,
        createdAt: now,
      }));

      await NewsModel.insertMany(docs);
      console.log(`  ${topicId}/${categoryId}: ${docs.length} 条`);

      // Update generation status
      await GenStatusModel.findOneAndUpdate(
        { key: `${topicId}_${categoryId}_${cache.date}` },
        { topicId, categoryId, date: cache.date, status: 'done', itemsCount: docs.length, updatedAt: new Date() },
        { upsert: true },
      );

      total += docs.length;
    }
  }

  console.log(`\n迁移完成，共 ${total} 条新闻`);
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error('迁移失败:', err);
  process.exit(1);
});
