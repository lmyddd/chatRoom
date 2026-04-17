# Chatroom 聊天室项目

一个基于 Vue 3 + Node.js + MongoDB + Socket.IO 的即时通讯项目，支持：

- 用户注册 / 登录
- 好友添加与管理
- 单聊与群聊
- 消息历史检索（关键词、时间范围）
- 文件上传、用户头像上传、群头像上传
- DeepSeek AI 对话
- WebSocket 实时消息推送

## 项目结构

```text
chatroom/
├─ server/               # Node.js + Express 后端
│  ├─ index.js           # HTTP(3000) 与 Socket(8082) 入口
│  ├─ router/            # 路由层
│  ├─ server/            # 业务控制层
│  ├─ dao/               # 数据访问与第三方服务
│  ├─ config/            # 数据库、邮箱等配置
│  └─ data/              # 上传文件与头像存储目录
└─ ui/                   # Vue 3 + Vite 前端
   ├─ src/
   │  ├─ api/            # 接口封装
   │  ├─ views/          # 页面
   │  ├─ components/     # 组件
   │  └─ socket.ts       # Socket.IO 客户端
   └─ package.json
```

## 技术栈

### 前端

- Vue 3
- TypeScript
- Vite
- Element Plus
- Pinia
- Axios
- Socket.IO Client

### 后端

- Node.js
- Express
- MongoDB (mongoose)
- Socket.IO
- Multer（文件上传）
- JWT
- Nodemailer
- Axios（DeepSeek API 调用）

## 运行环境

- Node.js 18+
- npm 9+
- MongoDB（本地默认 `mongodb://127.0.0.1:27017/chatroom`）

## 快速开始

## 1. 启动 MongoDB

请先确保本地 MongoDB 服务已启动。

## 2. 启动后端

```bash
cd server
npm install
node index.js
```

默认端口：

- HTTP API: `http://localhost:3000`
- Socket.IO: `http://localhost:8082`

## 3. 启动前端

新开一个终端执行：

```bash
cd ui
npm install
npm run dev
```

默认地址：

- 前端开发服务器：`http://localhost:5173`（Vite 默认端口）

## 核心配置说明

### 1) 数据库连接

后端数据库连接位于：`server/config/db.js`

当前默认值：

- `mongodb://127.0.0.1:27017/chatroom`

### 2) 前端 API 地址

前端请求基地址位于：`ui/src/utils/request.ts`

当前默认值：

- `http://localhost:3000`

### 3) Socket 地址

前端 Socket 连接位于：`ui/src/socket.ts`

当前默认值：

- `http://localhost:8082`

### 4) 邮箱配置

后端邮箱配置位于：`server/dao/emailserver.js`

用于注册相关邮件发送。

### 5) DeepSeek 配置

DeepSeek 调用位于：`server/dao/deepseek.js`

### 6) JWT 配置

JWT 配置位于：`server/dao/jwt.js`

## 安全建议（强烈建议）

发布到 GitHub 前，请确保所有敏感信息都通过环境变量提供，不要提交 `.env`：

- 数据库连接字符串使用 `MONGO_URI`
- JWT 密钥使用 `JWT_SECRET`
- 邮箱账号/授权码使用 `MAIL_USER`、`MAIL_PASS`
- DeepSeek 密钥使用 `DEEPSEEK_API_KEY`
- 前后端地址使用 `VITE_API_BASE_URL`、`VITE_SOCKET_URL`
- 将 `.env` 加入 `.gitignore`

建议变量示例：

```env
MONGO_URI=mongodb://127.0.0.1:27017/chatroom
HTTP_PORT=3000
SOCKET_PORT=8082
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=replace_with_a_long_random_secret
MAIL_USER=your_mail@example.com
MAIL_PASS=your_mail_auth_code
MAIL_HOST=smtp.qq.com
MAIL_PORT=465
MAIL_SECURE=true
DEEPSEEK_API_KEY=sk-xxxx
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
VITE_API_BASE_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:8082
```

建议使用示例文件：

- `server/.env.example`
- `ui/.env.example`

复制为 `.env` 后再填入真实值。

## 主要接口模块

后端路由主文件：`server/router/index.js`

接口按模块大致分为：

- 认证：`/signup/*`、`/signin/*`
- 搜索：`/search/*`
- 用户信息：`/userUpdate/*`
- 好友关系：`/friend/*`
- 首页聚合：`/index/*`
- 聊天记录：`/chat/*`
- AI 能力：`/deepseek/*`
- 文件上传：`/files/*`（见 `server/router/files.js`）

## 常见问题

### 1) 前端能打开但请求失败

请检查：

- 后端是否已运行在 `3000` 端口
- 前端 `API_BASE_URL` 是否与后端一致
- 浏览器控制台和后端日志是否有报错

### 2) 实时消息不通

请检查：

- Socket 服务是否在 `8082` 端口运行
- 前端 `ui/src/socket.ts` 地址是否正确
- 登录后 token 是否正确写入 localStorage

### 3) 上传失败

请检查：

- 请求字段名是否匹配（文件上传使用 `file`，头像上传使用 `avatar`）
- 上传大小是否超过后端限制
- 后端 `server/data/` 目录是否有写入权限
