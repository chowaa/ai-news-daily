import OpenAI from 'openai';
import { MODEL_GENERATE_LIMIT, type ICategory, type INewsItem, type ITopicConfig, type IModelConfig } from '@ai-news/shared';

export interface IDeepSeekService {
  generateNews(topic: ITopicConfig, category: ICategory, date: string, modelConfig: IModelConfig): Promise<INewsItem[]>;
}

export class DeepSeekService implements IDeepSeekService {
  private requestMap = new Map<string, Promise<INewsItem[]>>();

  async generateNews(topic: ITopicConfig, category: ICategory, date: string, modelConfig: IModelConfig): Promise<INewsItem[]> {
    const cacheKey = `${date}_${topic.id}_${category.id}`;
    const existing = this.requestMap.get(cacheKey);
    if (existing) return existing;

    const promise = this.doGenerate(topic, category, date, modelConfig);
    this.requestMap.set(cacheKey, promise);

    // Auto-clean after 30s
    setTimeout(() => this.requestMap.delete(cacheKey), 30000);

    return promise;
  }

  private async doGenerate(topic: ITopicConfig, category: ICategory, date: string, modelConfig: IModelConfig): Promise<INewsItem[]> {
    const client = new OpenAI({
      apiKey: modelConfig.apiKey,
      baseURL: modelConfig.baseURL,
    });

    const systemPrompt = [
      `你是一个${topic.name}领域的日报编辑。`,
      `为分类"${category.name}（${category.promptHint}）"生成${MODEL_GENERATE_LIMIT}条${date}的新闻。`,
      '',
      '要求：',
      '1. 每条新闻包含：title（标题）、summary（摘要，100字内）、content（正文，300-500字）、source（来源）',
      '2. 聚焦开发者视角：新工具发布、开源项目、论文解读、行业趋势',
      '3. 吸引人但不标题党',
      '',
      '严格以 JSON 数组格式返回，不要包含其他内容：',
      '[{"title":"...","summary":"...","content":"...","source":"..."}]',
    ].join('\n');

    const response = await client.chat.completions.create({
      model: modelConfig.modelName,
      messages: [{ role: 'system', content: systemPrompt }],
      temperature: 0.8,
      max_tokens: 4096,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) {
      throw Object.assign(new Error('DeepSeek returned empty response'), { code: 'DEEPSEEK_API_ERROR' });
    }

    const items = this.parseResponse(text, category.id, date);
    return items;
  }

  private parseResponse(raw: string, categoryId: string, date: string): INewsItem[] {
    let parsed: unknown[] = [];

    try {
      parsed = JSON.parse(raw) as unknown[];
    } catch {
      // Regex fallback: extract JSON array from text
      const match = raw.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]) as unknown[];
        } catch {
          throw Object.assign(new Error('Failed to parse AI response as JSON'), { code: 'DEEPSEEK_PARSE_ERROR' });
        }
      } else {
        throw Object.assign(new Error('Failed to parse AI response as JSON'), { code: 'DEEPSEEK_PARSE_ERROR' });
      }
    }

    if (!Array.isArray(parsed)) {
      throw Object.assign(new Error('AI response is not an array'), { code: 'DEEPSEEK_PARSE_ERROR' });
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
          source: typeof item.source === 'string' ? item.source : 'DeepSeek',
          url: typeof item.url === 'string' ? item.url : undefined,
          publishedAt: new Date().toISOString(),
        });
      }
    }

    if (validItems.length < 3) {
      throw Object.assign(new Error(`Only ${validItems.length} valid items parsed (minimum 3 required)`), { code: 'DEEPSEEK_PARSE_ERROR' });
    }

    return validItems;
  }
}
