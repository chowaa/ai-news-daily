import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

export interface INewsDoc {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  topicId: string;
  date: string;
  source: string;
  url?: string;
  publishedAt: string;
  createdAt: Date;
}

const newsSchema = new mongoose.Schema<INewsDoc>({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  summary: { type: String, required: true },
  content: { type: String, required: true },
  category: { type: String, required: true },
  topicId: { type: String, required: true },
  date: { type: String, required: true },
  source: { type: String, required: true },
  url: { type: String },
  publishedAt: { type: String, required: true },
  createdAt: { type: Date, default: () => new Date() },
});

newsSchema.index({ topicId: 1, category: 1, date: 1 });
newsSchema.index({ date: 1 });

export const NewsModel = mongoose.model<INewsDoc>('News', newsSchema);

export interface IGenerationStatusDoc {
  key: string;
  topicId: string;
  categoryId: string;
  date: string;
  status: 'pending' | 'generating' | 'done' | 'error';
  itemsCount?: number;
  error?: string;
  updatedAt: Date;
}

const genStatusSchema = new mongoose.Schema<IGenerationStatusDoc>({
  key: { type: String, required: true, unique: true },
  topicId: { type: String, required: true },
  categoryId: { type: String, required: true },
  date: { type: String, required: true },
  status: { type: String, required: true, enum: ['pending', 'generating', 'done', 'error'], default: 'pending' },
  itemsCount: { type: Number },
  error: { type: String },
  updatedAt: { type: Date, default: () => new Date() },
});

genStatusSchema.index({ topicId: 1, categoryId: 1, date: 1 });

export const GenStatusModel = mongoose.model<IGenerationStatusDoc>('GenerationStatus', genStatusSchema);

export async function connectDB(uri: string): Promise<void> {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.success(`[MongoDB] 连接成功 | ${uri.replace(/\/\/.*@/, '//***@')}`);
  } catch (err) {
    logger.error(`[MongoDB] 连接失败: ${err instanceof Error ? err.message : String(err)}`);
    throw err;
  }
}
