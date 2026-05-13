// Migration script for mongosh
const cache = JSON.parse(cat('D:/Desktop/test/ai-news-daily/data/cache/2026-05-12.json'));

const db = connect('mongodb://localhost:27017/ai-news-daily');

for (const [topicId, topicData] of Object.entries(cache.topics)) {
  for (const [categoryId, categoryData] of Object.entries(topicData.categories)) {
    const items = categoryData.items;
    if (!items || items.length === 0) continue;

    // Delete old entries
    db.news.deleteMany({ topicId, categoryId, date: cache.date });

    const now = new Date();
    const docs = items.map(item => ({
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

    db.news.insertMany(docs);
    print(`  ${topicId}/${categoryId}: ${docs.length} 条`);

    db.generationstatuses.updateOne(
      { key: `${topicId}_${categoryId}_${cache.date}` },
      { $set: { topicId, categoryId, date: cache.date, status: 'done', itemsCount: docs.length, updatedAt: new Date() } },
      { upsert: true },
    );
  }
}

const total = db.news.countDocuments({ date: cache.date });
print(`\n迁移完成，共 ${total} 条新闻`);
