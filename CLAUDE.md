# CLAUDE.md

## 项目概述
AI News Daily - 基于 LLM 聚合开发者新闻的 Web 应用。
pnpm workspaces monorepo：shared / server / client。

## 开发命令
- `pnpm dev` 同时启动前后端
- `pnpm dev:server` 仅启动后端（:3001）
- `pnpm dev:client` 仅启动前端（:5173）
- `pnpm typecheck` 所有包类型检查

## 技术栈
- 后端：Express + TypeScript + tsx
- 前端：React 18 + TypeScript + Vite + Ant Design + Tailwind
- AI 服务：DeepSeek API（OpenAI 兼容）
