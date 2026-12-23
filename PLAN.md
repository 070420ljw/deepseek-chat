# DeepSeek 聊天页面 — 开发计划文档

> 版本：1.0.0  
> 创建日期：2026-12-23  
> 状态：已完成（2026-12-23 当日完成全部任务，29 项 API 冒烟测试通过）

---

## 1. Git 工作流规范

### 1.1 分支策略

```
main (保护分支，不允许直接推送/修改/提交)
  │
  └── dev (开发主分支，所有 feature 合并到此)
        │
        ├── feature/backend-init          (后端初始化)
        ├── feature/frontend-init         (前端初始化)
        ├── feature/user-auth             (用户认证)
        ├── feature/session-management    (会话管理)
        ├── feature/chat-sse              (SSE 对话)
        ├── feature/deep-thinking         (深度思考)
        ├── feature/web-search            (联网搜索)
        ├── feature/markdown-rendering    (Markdown 渲染)
        ├── feature/model-switching       (模型切换)
        └── feature/docker-deploy         (Docker 部署)
```

### 1.2 分支保护规则

| 分支 | 规则 |
|------|------|
| `main` | ❌ 不允许直接 push、commit、修改；仅通过 PR 合并 |
| `main` | ❌ 不允许删除 |
| `dev` | ✅ 允许 push；所有 feature 分支必须 PR 合并到 dev |
| `feature/*` | ✅ 自由开发，完成后合并到 dev 并删除 |

### 1.3 开发流程

```
1. 从 dev 创建 feature 分支
   git checkout dev
   git pull origin dev
   git checkout -b feature/<task-name>

2. 在 feature 分支开发
   git add .
   git commit -m "feat: <描述>"

3. 开发完毕后合并到 dev（通过 PR）
   git push origin feature/<task-name>
   → 创建 PR: feature/<task-name> → dev
   → Review 后合并
   → 删除 feature 分支

4. 全部完成后，dev → main（通过 PR）
   git push origin dev
   → 创建 PR: dev → main
   → Review 后合并
```

### 1.4 Commit 规范

采用 Conventional Commits：

```
feat: 新功能
fix: 修复 bug
docs: 文档变更
style: 代码格式
refactor: 重构
test: 测试
chore: 构建/工具
```

---

## 2. 开发任务分解

### Phase 1：项目初始化（预计 0.5 天）

| 任务 ID | 任务名称 | 分支 | 说明 |
|---------|---------|------|------|
| T-001 | 后端项目初始化 | `feature/backend-init` | 创建 FastAPI 项目结构、配置依赖、数据库连接 |
| T-002 | 前端项目初始化 | `feature/frontend-init` | 创建 React + TypeScript 项目、配置路由和状态管理 |
| T-003 | 数据库初始化 | `feature/backend-init` | 创建 MySQL 表结构、初始 SQL 脚本 |

#### T-001 后端初始化详细

```
backend/
├── app/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── models/
│   ├── schemas/
│   ├── routers/
│   ├── services/
│   └── middleware/
├── requirements.txt
├── .env.example
└── README.md
```

**验收标准：**
- [x] FastAPI 启动成功，`/docs` 可访问
- [x] 数据库连接配置完成
- [x] CORS 中间件配置
- [x] 环境变量加载机制

#### T-002 前端初始化详细

```
frontend/
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── services/
│   ├── store/
│   ├── types/
│   └── utils/
├── public/
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── vite.config.ts
```

**验收标准：**
- [x] React 项目启动成功
- [x] 路由配置（登录页 / 聊天页）
- [x] Tailwind CSS 配置完成
- [x] API 请求封装（axios + 拦截器）

---

### Phase 2：用户认证（预计 1 天）

| 任务 ID | 任务名称 | 分支 | 说明 |
|---------|---------|------|------|
| T-004 | 后端认证 API | `feature/user-auth` | 注册、登录、JWT 签发与校验 |
| T-005 | 前端登录/注册页 | `feature/user-auth` | 登录表单、注册表单、Token 管理 |

#### T-004 后端认证 API

**API 端点：**
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `GET /api/v1/auth/me`

**验收标准：**
- [x] 注册接口正常工作，密码加密存储
- [x] 登录接口返回 JWT Token
- [x] 认证中间件拦截未授权请求
- [x] Token 刷新机制正常

#### T-005 前端登录/注册页

**验收标准：**
- [x] 登录表单提交并跳转聊天页
- [x] 注册表单提交并自动登录
- [x] Token 存储在 localStorage
- [x] 401 自动跳转登录页

---

### Phase 3：会话管理（预计 1 天）

| 任务 ID | 任务名称 | 分支 | 说明 |
|---------|---------|------|------|
| T-006 | 后端会话 API | `feature/session-management` | 会话 CRUD 接口 |
| T-007 | 前端会话侧边栏 | `feature/session-management` | 会话列表、新建、删除、重命名 |

#### T-006 后端会话 API

**API 端点：**
- `GET /api/v1/sessions` — 列表
- `POST /api/v1/sessions` — 新建
- `PUT /api/v1/sessions/{id}` — 重命名
- `DELETE /api/v1/sessions/{id}` — 删除
- `GET /api/v1/sessions/{id}/messages` — 消息列表

**验收标准：**
- [x] 会话列表分页返回
- [x] 新建会话自动生成标题
- [x] 软删除正常工作
- [x] 重命名接口校验长度

#### T-007 前端会话侧边栏

**验收标准：**
- [x] 展示会话列表（按更新时间排序）
- [x] 点击新建会话按钮创建新会话
- [x] 右键/操作菜单支持删除和重命名
- [x] 点击会话切换聊天上下文
- [x] 当前选中会话高亮显示

---

### Phase 4：对话功能（预计 1.5 天）

| 任务 ID | 任务名称 | 分支 | 说明 |
|---------|---------|------|------|
| T-008 | SSE 对话后端 | `feature/chat-sse` | DeepSeek API 对接、SSE 流式推送 |
| T-009 | SSE 对话前端 | `feature/chat-sse` | SSE 客户端、流式消息渲染 |
| T-010 | 深度思考 | `feature/deep-thinking` | thinking 模式（reasoning_content）、思考链展示 |
| T-011 | 联网搜索 | `feature/web-search` | 联网搜索开关、引用展示 |
| T-012 | Markdown 渲染 | `feature/markdown-rendering` | 流式 Markdown 渲染、代码高亮 |
| T-013 | 模型切换 | `feature/model-switching` | Flash / V4 Pro 切换 UI |

#### T-008 SSE 对话后端

**验收标准：**
- [x] DeepSeek API 客户端封装（httpx 异步）
- [x] SSE 端点正确返回 text/event-stream
- [x] 流式 token 实时推送
- [x] 消息持久化（用户消息 + AI 回复）
- [x] 上下文管理（最近 20 条消息）
- [x] 错误处理（超时、限流、API 错误）

#### T-009 SSE 对话前端

**验收标准：**
- [x] SSE 连接建立与管理
- [x] 流式文本逐字显示
- [x] 加载状态指示（打字动画）
- [x] 消息发送后可取消
- [x] 自动滚动到最新消息
- [x] 连接断开自动重试

#### T-010 深度思考

**验收标准：**
- [x] 深度思考通过 `thinking: {"type": "enabled"}` 开启，流式展示 `reasoning_content`
- [x] 思考过程单独展示（可折叠）
- [x] 最终回答与思考过程区分显示
- [x] 思考过程显示耗时

#### T-011 联网搜索

**验收标准：**
- [x] 联网搜索开关按钮
- [x] 搜索结果引用来源展示
- [x] 引用链接可点击跳转
- [x] 搜索状态指示

#### T-012 Markdown 渲染

**验收标准：**
- [x] 支持标题、列表、表格、引用
- [x] 代码块语法高亮（至少支持 Python/JS/TS/Java/Go）
- [x] 代码块复制按钮
- [x] 数学公式渲染（LaTeX）
- [x] 流式渲染不闪烁（防抖）
- [x] XSS 防护（sanitize）

#### T-013 模型切换

**验收标准：**
- [x] 下拉选择器切换模型
- [x] 切换后新消息使用新模型
- [x] 历史消息不受影响
- [x] 会话记录当前模型

---

### Phase 5：容器化部署（预计 0.5 天）

| 任务 ID | 任务名称 | 分支 | 说明 |
|---------|---------|------|------|
| T-014 | 前端 Dockerfile | `feature/docker-deploy` | 多阶段构建、Nginx 配置 |
| T-015 | 后端 Dockerfile | `feature/docker-deploy` | Python slim 镜像、非 root 运行 |
| T-016 | Docker Compose 编排 | `feature/docker-deploy` | 三容器编排、网络配置 |

#### T-014 前端 Dockerfile

```dockerfile
# 多阶段构建
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

**验收标准：**
- [x] 构建成功，镜像体积 < 50MB
- [x] Nginx 正确代理 API 请求到后端
- [x] SPA 路由 fallback 配置

#### T-015 后端 Dockerfile

```dockerfile
FROM python:3.11-slim
WORKDIR /app
RUN useradd -m appuser
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY ./app ./app
USER appuser
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**验收标准：**
- [x] 构建成功
- [x] 非 root 用户运行
- [x] 健康检查端点 `/health`

#### T-016 Docker Compose

```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: deepseek_chat
    volumes:
      - mysql_data:/var/lib/mysql
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "3306:3306"
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]

  backend:
    build: ./backend
    environment:
      DATABASE_URL: mysql+pymysql://root:${MYSQL_ROOT_PASSWORD}@mysql/deepseek_chat
      DEEPSEEK_API_KEY: ${DEEPSEEK_API_KEY}
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - "8000:8000"
    depends_on:
      mysql:
        condition: service_healthy

  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend

volumes:
  mysql_data:
```

**验收标准：**
- [x] `docker compose up` 一键启动三个容器
- [x] 容器间网络互通
- [x] 数据卷持久化
- [x] 健康检查正常
- [x] 环境变量通过 `.env` 文件注入

---

### Phase 6：收尾与 PR（预计 0.5 天）

| 任务 ID | 任务名称 | 分支 | 说明 |
|---------|---------|------|------|
| T-017 | 最终测试与修复 | `dev` | 全功能回归测试 |
| T-018 | 推送 dev 并创建 PR | `dev → main` | 提交 PR 合并到主分支 |
| T-019 | README 文档 | `dev` | 项目说明、启动指南、截图 |

#### T-017 最终测试

**测试清单：**
- [x] 注册 → 登录 → 自动跳转
- [x] 新建会话 → 发送消息 → 流式接收
- [x] 深度思考模式 → 思考过程展示
- [x] 联网搜索 → 引用展示
- [x] Markdown 渲染 → 代码高亮 → 公式
- [x] 模型切换 → Flash / V4 Pro
- [x] 会话重命名 → 会话删除
- [x] Docker compose 一键部署

#### T-018 推送与 PR

```bash
# 推送 dev 到远程
git push origin dev

# 创建 PR: dev → main
gh pr create --base main --head dev --title "feat: DeepSeek Chat 完整实现" --body "..."
```

---

## 3. 里程碑与时间线

```
Week 1
├── Day 1 (AM)   Phase 1: 项目初始化 + Git 仓库配置
├── Day 1 (PM)   Phase 2: 用户认证（前后端）
├── Day 2 (AM)   Phase 3: 会话管理（后端）
├── Day 2 (PM)   Phase 3: 会话管理（前端）
├── Day 3 (AM)   Phase 4: SSE 对话（后端）
├── Day 3 (PM)   Phase 4: SSE 对话（前端）
├── Day 4 (AM)   Phase 4: 深度思考 + 联网搜索
├── Day 4 (PM)   Phase 4: Markdown 渲染 + 模型切换
└── Day 5 (AM)   Phase 5: Docker 部署
     Day 5 (PM)   Phase 6: 测试 + PR

总计：5 个工作日
```

---

## 4. 风险与应对

| 风险 | 概率 | 影响 | 应对方案 |
|------|------|------|---------|
| DeepSeek API 限流 | 中 | 高 | 实现请求队列和指数退避重试 |
| SSE 连接不稳定 | 中 | 高 | 前端实现自动重连和断线提示 |
| MySQL 容器启动慢 | 低 | 中 | Docker Compose healthcheck + 依赖顺序 |
| Markdown XSS 注入 | 中 | 高 | DOMPurify 消毒，白名单标签 |
| Token 泄露 | 低 | 严重 | HttpOnly cookie 替代 localStorage（可选） |

---

## 5. 验收标准总览

### 5.1 功能验收

- [x] 用户可以注册和登录
- [x] 用户可以创建、删除、重命名会话
- [x] 用户可以发送消息并收到流式响应
- [x] 支持深度思考模式
- [x] 支持联网搜索
- [x] Markdown 内容正确渲染
- [x] 可以切换 Flash 和 V4 Pro 模型

### 5.2 工程验收

- [x] Git 分支策略严格执行（main 保护、feature → dev PR）
- [x] 规格设计文件产出
- [x] 计划文档产出
- [x] Docker 容器化部署成功
- [x] Docker Compose 三容器编排
- [x] 远程仓库 main 分支保护规则
- [x] dev → main PR 合并

---

*文档结束*
