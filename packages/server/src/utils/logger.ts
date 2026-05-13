import fs from 'node:fs';
import path from 'node:path';

const LOG_DIR = path.resolve('logs');

function ensureLogDir(): void {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function logFile(): string {
  ensureLogDir();
  const date = new Date().toISOString().slice(0, 10);
  return path.join(LOG_DIR, `${date}.log`);
}

function timestamp(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false });
}

function timestampISO(): string {
  return new Date().toISOString();
}

function writeFile(level: string, msg: string): void {
  try {
    ensureLogDir();
    // Strip ANSI color codes for file output
    const clean = msg.replace(/\x1b\[\d+m/g, '');
    fs.appendFileSync(logFile(), `[${timestampISO()}] [${level}] ${clean}\n`, 'utf-8');
  } catch {
    // Silently ignore file write errors
  }
}

const enabled = process.env.NODE_ENV !== 'test';

export const logger = {
  info(msg: string): void {
    if (enabled) {
      console.log(`\x1b[36m[${timestamp()}]\x1b[0m ${msg}`);
      writeFile('INFO', msg);
    }
  },
  success(msg: string): void {
    if (enabled) {
      console.log(`\x1b[32m[${timestamp()}]\x1b[0m ${msg}`);
      writeFile('SUCCESS', msg);
    }
  },
  warn(msg: string): void {
    if (enabled) {
      console.log(`\x1b[33m[${timestamp()}]\x1b[0m ${msg}`);
      writeFile('WARN', msg);
    }
  },
  error(msg: string): void {
    if (enabled) {
      console.log(`\x1b[31m[${timestamp()}]\x1b[0m ${msg}`);
      writeFile('ERROR', msg);
    }
  },
};
