# DeepSeek Chat

基于 DeepSeek API 的 AI 聊天应用，Vibe Coding 方式开发。支持用户注册登录、多会话管理、SSE 流式对话、Markdown 流式渲染、深度思考、联网搜索、Flash / V4 Pro 模型切换，Docker Compose 三容器一键部署。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS 4 + Zustand |
| 后端 | FastAPI + SQLAlchemy 2 + PyJWT + bcrypt + httpx + sse-starlette |
| 数据库 | MySQL 8.0 |
| AI | DeepSeek API（`deepseek-flash` / `deepseek-v4-pro`），Tavily 联网搜索 |
| 部署 | Docker + Docker Compose（frontend / backend / mysql 三容器） |

## 功能清单

- ✅ 注册 / 登录（bcrypt 加盐哈希、JWT access + refresh、失败 5 次锁定 15 分钟）
- ✅ 会话管理（列表、新建、重命名、软删除，首条消息自动生成标题）
- ✅ SSE 流式对话（逐 token 推送、可中途停止、消息持久化、最近 20 条上下文）
- ✅ Markdown 流式渲染（GFM 表格/列表、代码高亮 + 复制按钮、LaTeX 公式、50ms 节流防闪烁、XSS 安全）
- ✅ 深度思考（`thinking: enabled`，思考链可折叠展示、显示耗时）
- ✅ 联网搜索（Tavily 实时检索，回答带 [n] 引用，来源列表可点击跳转）
- ✅ 模型切换（Flash / V4 Pro，会话记录当前模型，历史消息不受影响）

## 快速开始

### 方式一：Docker Compose（推荐）

```bash
cp .env.example .env   # 填入 DEEPSEEK_API_KEY / TAVILY_API_KEY / JWT_SECRET
docker compose up -d --build
```

访问 http://localhost:3000 （前端 Nginx 自动代理 /api 到后端容器）。

### 方式二：本地开发

```bash
# 1. MySQL（可用 Docker 单独起；本机 3306 被占用时改用 3307，并同步修改 backend/.env）
docker run -d --name deepseek-mysql -e MYSQL_ROOT_PASSWORD=deepseek123 -e MYSQL_DATABASE=deepseek_chat -p 3307:3306 mysql:8.0

# 2. 后端
cd backend
cp .env.example .env   # 填写密钥
python -m venv .venv && .venv/Scripts/pip install -r requirements.txt   # Windows
.venv/Scripts/uvicorn app.main:app --reload --port 8000

# 3. 前端
cd frontend
npm install
npm run dev            # http://localhost:5173，/api 代理到 8000
```

## Git 工作流

```
main（保护分支：禁止直接推送/删除，仅 PR 合并）
 └── dev（开发主分支）
      └── feature/*（每个任务独立分支，完成后合并回 dev）
```

分支列表：`feature/backend-init`、`feature/frontend-init`、`feature/user-auth`、`feature/session-management`、`feature/chat-sse`、`feature/deep-thinking`、`feature/web-search`、`feature/markdown-rendering`、`feature/model-switching`、`feature/docker-deploy`。

全部功能完成后推送 dev，提交 PR：dev → main 合并。详见 [PLAN.md](PLAN.md)。

## API 一览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/v1/auth/register` | 注册（自动登录） |
| POST | `/api/v1/auth/login` | 登录 |
| POST | `/api/v1/auth/refresh` | 刷新 Token |
| GET | `/api/v1/auth/me` | 当前用户 |
| GET/POST | `/api/v1/sessions` | 会话列表 / 新建 |
| PUT/DELETE | `/api/v1/sessions/{id}` | 重命名 / 删除 |
| GET | `/api/v1/sessions/{id}/messages` | 消息历史 |
| POST | `/api/v1/chat` | SSE 流式对话 |
| GET | `/health` | 健康检查 |

SSE 事件：`message`（token / thinking / web_search / search_start）、`done`、`error`。详见 [SPEC.md](SPEC.md)。

## 项目结构

```
├── backend/          FastAPI 后端（app/routers、services、models、schemas）
├── frontend/         React 前端（pages、components、store、services）
├── docker-compose.yml  三容器编排
├── init.sql          MySQL 初始化
├── SPEC.md           规格设计文件
└── PLAN.md           开发计划文档
```

## 环境变量

见 `.env.example`（compose 用）与 `backend/.env.example`（本地开发用）。密钥文件一律不提交仓库。