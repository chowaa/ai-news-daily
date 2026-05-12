import fs from 'node:fs';
import path from 'node:path';
import { CACHE_TTL_HOURS, type INewsItem, type ITopicConfig } from '@ai-news/shared';
import { getCacheDir } from '../config.js';

interface ICacheEntry {
  items: INewsItem[];
  cachedAt: string;
  expiresAt: string;
}

interface ICacheDay {
  date: string;
  topics: Record<string, {
    categories: Record<string, ICacheEntry>;
  }>;
}

export interface ICacheService {
  get(topicId: string, categoryId: string, date: string): INewsItem[] | null;
  set(topicId: string, categoryId: string, date: string, items: INewsItem[]): void;
  isExpired(topicId: string, categoryId: string, date: string): boolean;
  getCachedAt(topicId: string, categoryId: string, date: string): string | null;
}

export class JsonCacheService implements ICacheService {
  private loadDay(date: string): ICacheDay | null {
    try {
      const filePath = path.join(getCacheDir(), `${date}.json`);
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw) as ICacheDay;
    } catch {
      return null;
    }
  }

  private saveDay(day: ICacheDay): void {
    const filePath = path.join(getCacheDir(), `${day.date}.json`);
    fs.writeFileSync(filePath, JSON.stringify(day, null, 2), 'utf-8');
  }

  private ensureDay(date: string): ICacheDay {
    const existing = this.loadDay(date);
    if (existing) return existing;
    return { date, topics: {} };
  }

  get(topicId: string, categoryId: string, date: string): INewsItem[] | null {
    const day = this.loadDay(date);
    if (!day) return null;
    const entry = day.topics[topicId]?.categories[categoryId];
    if (!entry) return null;
    if (this.isExpired(topicId, categoryId, date)) return null;
    return entry.items;
  }

  set(topicId: string, categoryId: string, date: string, items: INewsItem[]): void {
    const day = this.ensureDay(date);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + CACHE_TTL_HOURS * 60 * 60 * 1000);

    if (!day.topics[topicId]) {
      day.topics[topicId] = { categories: {} };
    }
    day.topics[topicId]!.categories[categoryId] = {
      items,
      cachedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
    this.saveDay(day);
  }

  isExpired(topicId: string, categoryId: string, date: string): boolean {
    const day = this.loadDay(date);
    if (!day) return true;
    const entry = day.topics[topicId]?.categories[categoryId];
    if (!entry) return true;
    return new Date() >= new Date(entry.expiresAt);
  }

  getCachedAt(topicId: string, categoryId: string, date: string): string | null {
    const day = this.loadDay(date);
    if (!day) return null;
    const entry = day.topics[topicId]?.categories[categoryId];
    return entry?.cachedAt ?? null;
  }
}
