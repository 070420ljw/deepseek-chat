# DeepSeek 聊天页面 — 规格设计文件

> 版本：1.0.0  
> 创建日期：2026-12-23  
> 状态：已实现（与代码一致，模型标识 deepseek-flash / deepseek-v4-pro）

---

## 1. 项目概述

### 1.1 项目名称

**DeepSeek Chat** — 基于 DeepSeek API 的 AI 聊天应用

### 1.2 项目目标

使用 Vibe Coding 的方式，构建一套完整的 DeepSeek 聊天页面，支持用户认证、多会话管理、流式对话输出、深度思考与联网搜索等核心能力。

### 1.3 技术栈

| 层级 | 技术选型 | 版本要求 |
|------|---------|---------|
| 前端 | React + TypeScript | React 18+ |
| 后端 | FastAPI + Python | Python 3.11+ |
| 数据库 | MySQL | 8.0+ |
| 容器化 | Docker + Docker Compose | Docker 24+ |
| AI 模型 | DeepSeek API (flash / v4 Pro) | — |

---

## 2. 系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────┐
│                      Docker Network                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────┐    ┌──────────────┐    ┌───────────┐  │
│  │   Frontend   │───▶│   Backend    │───▶│   MySQL   │  │
│  │  (React +    │    │  (FastAPI)   │    │  (8.0+)   │  │
│  │   Nginx)     │    │              │    │           │  │
│  │  Port: 3000  │    │  Port: 8000  │    │ Port:3306 │  │
│  └──────────────┘    └──────────────┘    └───────────┘  │
│                              │                           │
│                              ▼                           │
│                       ┌──────────────┐                   │
│                       │ DeepSeek API │                   │
│                       │ (External)   │                   │
│                       └──────────────┘                   │
└─────────────────────────────────────────────────────────┘
```

### 2.2 通信协议

| 场景 | 协议 | 说明 |
|------|------|------|
| 用户认证 | HTTPS/REST | JWT Token 认证 |
| 普通请求 | HTTPS/REST | 会话 CRUD 操作 |
| 对话流式输出 | SSE (Server-Sent Events) | 实时流式文本推送 |

---

## 3. 功能需求规格

### 3.1 用户认证模块

#### 3.1.1 注册

- **输入**：用户名（3-20字符）、密码（8-32字符）、邮箱（可选）
- **处理**：密码使用 bcrypt 加盐哈希，生成唯一用户 ID
- **输出**：返回 JWT Token（access_token + refresh_token）
- **约束**：用户名唯一，注册后自动登录

#### 3.1.2 登录

- **输入**：用户名 + 密码
- **处理**：校验密码哈希，签发 JWT
- **输出**：返回 access_token（有效期 2h）+ refresh_token（有效期 7d）
- **约束**：连续 5 次失败锁定 15 分钟

#### 3.1.3 JWT 鉴权

- access_token 放在 `Authorization: Bearer <token>` 请求头
- 后端中间件校验 token 有效性
- token 过期后使用 refresh_token 刷新

### 3.2 会话管理模块

#### 3.2.1 会话列表

- 返回当前用户的所有会话，按最后更新时间倒序
- 分页：每页 20 条，支持游标分页
- 每条会话返回：id、title、created_at、updated_at、message_count

#### 3.2.2 新建会话

- 自动生成标题（取第一条消息的前 30 个字符）
- 支持指定模型（flash / v4-pro），默认为 flash

#### 3.2.3 删除会话

- 软删除（标记 is_deleted = true）
- 同时删除该会话下的所有消息（级联软删除）

#### 3.2.4 重命名会话

- **输入**：新标题（1-100 字符）
- **约束**：标题长度限制，特殊字符过滤

### 3.3 对话模块

#### 3.3.1 发送消息（SSE 流式）

- **请求格式**：
  ```json
  {
    "session_id": "uuid",
    "message": "用户输入内容",
    "model": "deepseek-flash | deepseek-v4-pro",
    "enable_thinking": true,
    "enable_web_search": true
  }
  ```

- **SSE 响应格式**：
  ```
  event: message
  data: {"type": "token", "content": "部分文本", "is_thinking": false}

  event: message
  data: {"type": "thinking", "content": "思考过程文本"}

  event: message
  data: {"type": "web_search", "results": [...]}

  event: done
  data: {"message_id": "uuid", "usage": {"prompt_tokens": 100, "completion_tokens": 200}}

  event: error
  data: {"code": "RATE_LIMIT", "message": "请求过于频繁"}
  ```

- **约束**：
  - 单次请求超时：120 秒
  - 消息长度限制：用户输入不超过 8000 字符
  - 上下文窗口：最近 20 条消息（可配置）

#### 3.3.2 深度思考模式

- 通过请求参数 `thinking: {"type": "enabled"}` 开启思考模式（`reasoning_effort: high`）
- SSE 流中先返回 `thinking` 类型事件（思考过程，来自 API 的 `reasoning_content` 增量字段）
- 再返回 `token` 类型事件（最终回答）
- 前端可折叠展示思考过程

#### 3.3.3 联网搜索

- 请求中携带 `enable_web_search: true`
- 后端通过 Tavily 搜索 API 获取结果并注入模型上下文（DeepSeek API 本身不提供联网搜索）
- SSE 流中返回 `web_search` 类型事件（引用来源）
- 前端在回答底部展示引用链接

### 3.4 模型切换

| 模型 | API 标识 | 特点 |
|------|---------|------|
| Flash | `deepseek-flash` | DeepSeek-V4.1-Flash，快速响应，适合日常对话 |
| V4 Pro | `deepseek-v4-pro` | DeepSeek-V4-Pro，旗舰模型，回答质量更高 |

两个模型均支持思考模式（`thinking` 参数），深度思考开关独立于模型选择。

- 用户在会话内可实时切换模型
- 切换模型不影响历史消息
- 每个会话记录当前使用的模型

### 3.5 Markdown 流式渲染

- 支持 GFM（GitHub Flavored Markdown）
- 代码块语法高亮（支持 50+ 语言）
- 数学公式（LaTeX）渲染
- 表格、列表、引用块
- 流式渲染：逐 token 追加并实时解析 Markdown
- 防抖优化：避免每个 token 都触发完整重新渲染

---

## 4. 数据库设计

### 4.1 ER 图

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│    users     │────▶│   sessions   │────▶│   messages   │
├──────────────┤     ├──────────────┤     ├──────────────┤
│ id (PK)      │     │ id (PK)      │     │ id (PK)      │
│ username     │     │ user_id (FK) │     │ session_id   │
│ password_hash│     │ title        │     │ role         │
│ email        │     │ model        │     │ content      │
│ created_at   │     │ is_deleted   │     │ thinking     │
│ updated_at   │     │ created_at   │     │ web_refs     │
│ last_login   │     │ updated_at   │     │ token_usage  │
│ is_locked    │     │              │     │ created_at   │
└──────────────┘     └──────────────┘     └──────────────┘
```

### 4.2 表结构

#### users 表

```sql
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NULL,
    login_fail_count INT DEFAULT 0,
    locked_until TIMESTAMP NULL,
    INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

#### sessions 表

```sql
CREATE TABLE sessions (
    id VARCHAR(36) PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(100) NOT NULL DEFAULT '新会话',
    model VARCHAR(50) NOT NULL DEFAULT 'deepseek-flash',
    is_deleted TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_deleted_updated (user_id, is_deleted, updated_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

#### messages 表

```sql
CREATE TABLE messages (
    id VARCHAR(36) PRIMARY KEY,
    session_id VARCHAR(36) NOT NULL,
    role ENUM('user', 'assistant', 'system') NOT NULL,
    content TEXT NOT NULL,
    thinking_content TEXT DEFAULT NULL,
    web_references JSON DEFAULT NULL,
    token_usage JSON DEFAULT NULL,
    is_deleted TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
    INDEX idx_session_deleted_created (session_id, is_deleted, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## 5. API 设计

### 5.1 API 总览

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/auth/register` | 用户注册 | 否 |
| POST | `/api/v1/auth/login` | 用户登录 | 否 |
| POST | `/api/v1/auth/refresh` | 刷新 Token | 否 |
| GET | `/api/v1/sessions` | 会话列表 | 是 |
| POST | `/api/v1/sessions` | 新建会话 | 是 |
| GET | `/api/v1/sessions/{id}` | 会话详情 | 是 |
| PUT | `/api/v1/sessions/{id}` | 重命名会话 | 是 |
| DELETE | `/api/v1/sessions/{id}` | 删除会话 | 是 |
| GET | `/api/v1/sessions/{id}/messages` | 消息列表 | 是 |
| POST | `/api/v1/chat` | 发送消息 (SSE) | 是 |

### 5.2 统一响应格式

```json
{
    "code": 200,
    "message": "success",
    "data": { ... }
}
```

错误响应：

```json
{
    "code": 401,
    "message": "Token expired",
    "data": null
}
```

### 5.3 SSE 端点详细设计

```
POST /api/v1/chat
Content-Type: application/json
Authorization: Bearer <token>
Accept: text/event-stream

Request Body:
{
    "session_id": "uuid",
    "message": "string",
    "model": "deepseek-flash | deepseek-v4-pro",
    "enable_thinking": true,
    "enable_web_search": false
}

Response: text/event-stream
```

---

## 6. 前端组件设计

### 6.1 页面结构

```
┌─────────────────────────────────────────────────────────────┐
│                        App Layout                            │
├────────────────┬────────────────────────────────────────────┤
│                │                                            │
│   Sidebar      │            Chat Area                       │
│                │                                            │
│ ┌────────────┐ │ ┌────────────────────────────────────────┐ │
│ │ New Chat   │ │ │ Message List                           │ │
│ ├────────────┤ │ │  ┌─────────────────────────────────┐   │ │
│ │ Session 1  │ │ │  │ User Message                     │   │ │
│ │ Session 2  │ │ │  ├─────────────────────────────────┤   │ │
│ │ Session 3  │ │ │  │ Assistant Message                │   │ │
│ │ ...        │ │ │  │ [Thinking ▼]  [Web Refs ▼]      │   │ │
│ └────────────┘ │ │  │ [Markdown Rendered Content]      │   │ │
│                │ │  └─────────────────────────────────┘   │ │
│                │ ├────────────────────────────────────────┤ │
│                │ │ Input Area                             │ │
│                │ │ [Model: Flash ▼] [🧠] [🌐]            │ │
│                │ │ ┌──────────────────────────────┐ [Send]│ │
│                │ │ │ Type your message...         │       │ │
│                │ │ └──────────────────────────────┘       │ │
│                │ └────────────────────────────────────────┘ │
├────────────────┴────────────────────────────────────────────┤
│                    Login / Register Page                     │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 核心组件

| 组件 | 职责 |
|------|------|
| `App` | 路由管理、全局状态 |
| `AuthProvider` | JWT Token 管理、登录状态 |
| `Sidebar` | 会话列表、新建/删除/重命名 |
| `ChatArea` | 消息展示、SSE 连接管理 |
| `MessageBubble` | 单条消息渲染（用户/AI） |
| `MarkdownRenderer` | Markdown 流式渲染引擎 |
| `ThinkingBlock` | 深度思考内容折叠展示 |
| `WebReferences` | 联网搜索引用展示 |
| `ChatInput` | 输入框、模型切换、功能开关 |
| `ModelSelector` | Flash / V4 Pro 切换 |
| `LoginPage` | 登录表单 |
| `RegisterPage` | 注册表单 |

### 6.3 前端技术依赖

| 库 | 用途 |
|------|------|
| `react-router-dom` | 路由管理 |
| `zustand` | 轻量状态管理 |
| `react-markdown` | Markdown 渲染 |
| `react-syntax-highlighter` | 代码高亮 |
| `rehype-katex` | 数学公式 |
| `remark-gfm` | GFM 支持 |
| `@microsoft/fetch-event-source` | SSE 客户端 |
| `axios` | HTTP 请求 |
| `tailwindcss` | CSS 框架 |

---

## 7. 后端模块设计

### 7.1 项目结构

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI 入口
│   ├── config.py            # 配置管理
│   ├── database.py          # 数据库连接
│   ├── models/              # SQLAlchemy 模型
│   │   ├── user.py
│   │   ├── session.py
│   │   └── message.py
│   ├── schemas/             # Pydantic 请求/响应模型
│   │   ├── auth.py
│   │   ├── session.py
│   │   └── chat.py
│   ├── routers/             # API 路由
│   │   ├── auth.py
│   │   ├── sessions.py
│   │   └── chat.py
│   ├── services/            # 业务逻辑
│   │   ├── auth_service.py
│   │   ├── session_service.py
│   │   ├── chat_service.py
│   │   └── deepseek_client.py
│   └── middleware/          # 中间件
│       ├── auth_middleware.py
│       └── cors_middleware.py
├── requirements.txt
└── Dockerfile
```

### 7.2 后端依赖

| 库 | 用途 |
|------|------|
| `fastapi` | Web 框架 |
| `uvicorn` | ASGI 服务器 |
| `sqlalchemy` | ORM |
| `pymysql` | MySQL 驱动 |
| `pydantic` | 数据校验 |
| `python-jose` | JWT 处理 |
| `passlib[bcrypt]` | 密码哈希 |
| `httpx` | 异步 HTTP 客户端（调 DeepSeek API） |
| `sse-starlette` | SSE 支持 |

---

## 8. 非功能性需求

### 8.1 安全性

- 所有 API 端点强制 HTTPS（生产环境）
- 密码 bcrypt 加盐哈希，cost factor = 12
- JWT 签名算法：HS256，密钥长度 256 位
- SQL 注入防护：使用 ORM 参数化查询
- XSS 防护：前端 Markdown 渲染消毒（sanitize）
- CORS：仅允许前端域名
- Rate Limiting：每用户 60 次/分钟

### 8.2 性能

- SSE 连接复用，避免频繁建连
- 消息列表分页加载，避免一次拉取全部
- 数据库索引覆盖高频查询
- 前端 Markdown 渲染防抖（16ms debounce）

### 8.3 可观测性

- 后端日志：结构化 JSON 日志
- 请求追踪：每次请求生成 trace_id
- SSE 连接状态监控
- API 响应时间统计

---

## 9. Docker 部署设计

### 9.1 容器架构

```yaml
services:
  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    depends_on:
      - mysql
    environment:
      - DATABASE_URL=mysql+pymysql://...
      - DEEPSEEK_API_KEY=${DEEPSEEK_API_KEY}

  mysql:
    image: mysql:8.0
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
```

### 9.2 Dockerfile 设计原则

**前端 Dockerfile**：
- 多阶段构建：node 编译 → nginx 运行
- 最终镜像基于 nginx:alpine（~25MB）
- 内置 API 反向代理配置

**后端 Dockerfile**：
- 多阶段构建：安装依赖 → 最小运行镜像
- 基于 python:3.11-slim
- 非 root 用户运行

---

## 10. 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `DEEPSEEK_API_KEY` | DeepSeek API 密钥 | 必填 |
| `DATABASE_URL` | MySQL 连接字符串 | 必填 |
| `JWT_SECRET` | JWT 签名密钥 | 随机生成 |
| `JWT_ALGORITHM` | JWT 算法 | HS256 |
| `ACCESS_TOKEN_EXPIRE` | access_token 过期（分钟） | 120 |
| `REFRESH_TOKEN_EXPIRE` | refresh_token 过期（天） | 7 |
| `CORS_ORIGINS` | 允许的前端域名 | http://localhost:3000 |
| `MAX_CONTEXT_MESSAGES` | 上下文最大消息数 | 20 |

---

*文档结束*
