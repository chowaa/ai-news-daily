# AI News Daily

基于 LLM（DeepSeek API）聚合开发者新闻的 Web 应用。支持可配置的主题和分类浏览。

A web application that aggregates developer news using LLM (DeepSeek API), with configurable topics and category browsing.

## 技术栈 / Tech Stack

| 层 | 技术 |
|---|------|
| 包管理 | pnpm (workspaces monorepo) |
| 后端 | Express + TypeScript + tsx |
| 前端 | React 18 + TypeScript + Vite |
| UI | Ant Design 5.x + Tailwind CSS 4 |
| AI | DeepSeek API（OpenAI 兼容） |
| 缓存 | JSON 文件（按日期分层） |

## 项目结构 / Project Structure

```
ai-news-daily/
├── packages/
│   ├── shared/          # 共享类型
│   ├── server/          # Express 后端
│   └── client/          # React 前端
├── data/                # 运行时缓存和配置
└── docs/superpowers/    # 设计文档与实现计划
```

## 快速开始 / Quick Start

```bash
# 安装依赖
pnpm install

# 启动开发服务器（前后端同时）
pnpm dev
```

打开 `http://localhost:5173`，在 **设置页**（`/settings`）配置 DeepSeek API Key，然后回到首页浏览新闻。

## 功能 / Features

- 可配置主题和分类（运行时配置，无需改代码）
- 深色/浅色模式切换
- 无限滚动加载
- 关键词搜索 + 日期筛选
- JSON 文件缓存（2 小时有效期）
- 模型 API 可在设置页中配置

## 开发命令 / Dev Commands

```bash
pnpm dev            # 同时启动前后端
pnpm dev:server     # 仅启动后端 (:3001)
pnpm dev:client     # 仅启动前端 (:5173)
pnpm typecheck      # 全部包类型检查
pnpm build          # 全部包构建
```
