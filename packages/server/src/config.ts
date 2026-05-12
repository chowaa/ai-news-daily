import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_APP_CONFIG, type IAppConfig, type IModelConfig, type ITopicConfig } from '@ai-news/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', '..', 'data');
const CONFIG_PATH = path.join(DATA_DIR, 'config.json');

let cachedConfig: IAppConfig | null = null;

export function getDataDir(): string {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return DATA_DIR;
}

export function loadConfig(): IAppConfig {
  if (cachedConfig) return cachedConfig;

  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
      const fileConfig = JSON.parse(raw) as Partial<IAppConfig>;

      const model: IModelConfig = {
        ...DEFAULT_APP_CONFIG.model,
        ...(fileConfig.model ?? {}),
        apiKey: fileConfig.model?.apiKey || process.env['DEEPSEEK_API_KEY'] || '',
      };

      const topics: ITopicConfig[] = fileConfig.topics ?? DEFAULT_APP_CONFIG.topics;

      cachedConfig = { model, topics };
    } else {
      const defaultConfig: IAppConfig = {
        ...DEFAULT_APP_CONFIG,
        model: {
          ...DEFAULT_APP_CONFIG.model,
          apiKey: process.env['DEEPSEEK_API_KEY'] || '',
        },
      };
      saveConfig(defaultConfig);
      cachedConfig = defaultConfig;
    }
  } catch {
    cachedConfig = {
      ...DEFAULT_APP_CONFIG,
      model: {
        ...DEFAULT_APP_CONFIG.model,
        apiKey: process.env['DEEPSEEK_API_KEY'] || '',
      },
    };
  }

  return cachedConfig;
}

export function saveConfig(config: IAppConfig): void {
  getDataDir();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
  cachedConfig = config;
}

export function getCacheDir(): string {
  const dir = path.join(getDataDir(), 'cache');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function reloadConfig(): IAppConfig {
  cachedConfig = null;
  return loadConfig();
}
