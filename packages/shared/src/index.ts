// === news.ts ===
export type CategoryId = string;

export interface ICategory {
  id: CategoryId;
  name: string;
  promptHint: string;
}

export interface ITopicConfig {
  id: string;
  name: string;
  categories: ICategory[];
}

export interface INewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: CategoryId;
  source: string;
  url?: string;
  publishedAt: string;
}

// === api.ts ===
export interface IPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface IApiResponse<T> {
  data: T[];
  pagination: IPagination;
  meta: {
    cached: boolean;
    cachedAt?: string;
  };
}

export interface IApiError {
  code: string;
  message: string;
}

export interface IModelConfig {
  provider: string;
  apiKey: string;
  baseURL: string;
  modelName: string;
}

export interface IAppConfig {
  model: IModelConfig;
  topics: ITopicConfig[];
}

// === defaults ===
export const DEFAULT_MODEL_CONFIG: IModelConfig = {
  provider: 'deepseek',
  apiKey: '',
  baseURL: 'https://api.deepseek.com/v1',
  modelName: 'deepseek-v4-pro',
};

export const DEFAULT_TOPICS: ITopicConfig[] = [
  {
    id: 'ai-dev',
    name: 'AI 开发',
    categories: [
      { id: 'llm', name: '大模型', promptHint: '大语言模型技术与应用' },
      { id: 'tools', name: '工具链', promptHint: 'AI 开发工具与框架' },
      { id: 'opensource', name: '开源项目', promptHint: '开源 AI 项目与社区' },
      { id: 'industry', name: '行业动态', promptHint: 'AI 行业趋势与政策' },
    ],
  },
];

export const DEFAULT_APP_CONFIG: IAppConfig = {
  model: DEFAULT_MODEL_CONFIG,
  topics: DEFAULT_TOPICS,
};

export const MODEL_GENERATE_LIMIT = 15;
export const API_PAGE_SIZE_DEFAULT = 10;
export const API_PAGE_SIZE_MAX = 20;
export const CACHE_TTL_HOURS = 2;
