# 即梦AI - 一站式AI创作平台

> 基于Next.js的AI图像生成平台，支持灵感创作、AI图像生成、资产管理等功能。

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 初始化数据库
npx prisma generate
npx prisma db push

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

## 📦 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 14 (App Router) |
| 语言 | TypeScript |
| UI | TailwindCSS + React |
| 数据库 | SQLite + Prisma ORM |
| 认证 | JWT (jsonwebtoken) + bcryptjs |
| API | Next.js API Routes |
| 图像生成 | Doubao Seedream API (火山引擎) |

## 📁 项目结构

```
├── app/                          # Next.js App Router
│   ├── page.tsx                  # 主页面（布局+状态管理）
│   ├── layout.tsx                # 根布局
│   ├── globals.css               # 全局样式
│   ├── admin/                    # 管理后台
│   │   ├── page.tsx              # 管理后台首页
│   │   ├── layout.tsx            # 管理后台布局
│   │   ├── login/page.tsx        # 管理员登录
│   │   ├── users/page.tsx        # 用户管理
│   │   ├── generations/page.tsx  # 生成记录管理
│   │   ├── files/page.tsx        # 文件管理
│   │   ├── models/page.tsx       # 模型配置管理
│   │   └── logs/page.tsx         # 日志查看
│   └── api/                      # API路由
│       ├── auth/                 # 认证API
│       │   ├── login/route.ts    # 登录
│       │   └── register/route.ts # 注册
│       ├── models/route.ts       # 获取可用模型列表
│       ├── files/route.ts        # 文件操作
│       └── admin/                # 管理后台API
│           ├── users/route.ts    # 用户管理API
│           ├── generations/route.ts  # 生成记录API
│           ├── files/route.ts    # 文件管理API
│           ├── models/route.ts   # 模型配置API
│           ├── logs/route.ts     # 日志API
│           └── stats/route.ts    # 统计数据API
│
├── components/                   # React组件
│   ├── sidebar.tsx               # 左侧导航栏
│   ├── history-panel.tsx         # 历史对话列表面板
│   ├── login-modal.tsx           # 登录弹窗
│   ├── image-detail-modal.tsx    # 图片详情弹窗
│   ├── generation-component.tsx  # 生成组件（输入框+发送）
│   └── tabs/                     # 功能模块标签页
│       ├── inspiration-tab.tsx   # 灵感模块
│       ├── generate-tab.tsx      # 生成模块（核心）
│       ├── creation-tab.tsx      # 默认创作模块
│       └── assets-tab.tsx        # 资产模块
│
├── lib/                          # 工具库
│   ├── prisma.ts                 # Prisma数据库客户端
│   └── auth.ts                   # 认证工具函数
│
├── prisma/                       # 数据库配置
│   ├── schema.prisma             # 数据库模型定义
│   ├── dev.db                    # SQLite数据库文件
│   ├── seed.ts                   # 种子数据脚本
│   └── seed.js                   # 编译后的种子脚本
│
└── 配置文件
    ├── package.json              # 项目依赖和脚本
    ├── next.config.mjs           # Next.js配置
    ├── tailwind.config.ts        # TailwindCSS配置
    ├── tsconfig.json             # TypeScript配置
    ├── postcss.config.mjs        # PostCSS配置
    └── prisma.config.ts          # Prisma配置
```

## 🎯 核心功能模块

### 1. 灵感模块 (InspirationTab)
- 用户输入关键词
- 点击发送后跳转到生成模块
- 传递关键词到生成模块

### 2. 生成模块 (GenerateTab)
- **核心功能**：AI图像生成
- 支持多轮对话/多次提问
- 每次生成2张图片
- 图片比例选择（21:9、16:9、3:2、4:3、1:1、3:4、2:3、9:16）
- 支持图片预览、收藏
- 支持重新生成

### 3. 资产模块 (AssetsTab)
- 按日期分组展示所有生成的图片
- 图片浏览和选择

### 4. 历史对话列表 (HistoryPanel)
- 显示所有历史对话
- 缩略图显示最新生成的图片
- 支持搜索历史对话
- 支持删除对话（二次确认弹窗）
- 点击历史对话直接加载，不重新调用API

### 5. 管理后台 (/admin)
- 需要管理员登录
- 用户管理、生成记录管理、文件管理
- 模型配置管理、日志查看

## 🗄️ 数据库模型

### User (用户)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| username | String | 用户名（唯一） |
| email | String | 邮箱（唯一） |
| password | String | 密码（加密） |
| role | Role | 角色（USER/ADMIN） |
| avatar | String? | 头像 |

### Generation (生成记录)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| userId | String | 关联用户 |
| type | GenerationType | 类型（IMAGE/VIDEO/TEXT） |
| prompt | String | 提示词 |
| result | String? | 生成结果 |
| status | GenerationStatus | 状态（PENDING/PROCESSING/COMPLETED/FAILED） |
| parameters | Json? | 生成参数 |

### File (文件)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| userId | String | 关联用户 |
| filename | String | 文件名 |
| originalName | String | 原始文件名 |
| path | String | 文件路径 |
| size | Int | 文件大小 |
| mimeType | String | MIME类型 |
| type | FileType | 文件类型 |

### Log (日志)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| userId | String? | 关联用户 |
| action | String | 操作 |
| module | String | 模块 |
| description | String | 描述 |
| level | LogLevel | 日志级别 |

### ModelConfig (模型配置)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| name | String | 模型名称 |
| key | String | 模型标识（唯一） |
| description | String? | 描述 |
| category | String | 分类 |
| order | Int | 排序 |
| enabled | Boolean | 是否启用 |

## 📡 API接口

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |

### 公共
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/models?category=image` | 获取图像生成模型列表 |

### 图像生成API
- **端点**: `https://ark.cn-beijing.volces.com/api/v3/images/generations`
- **模型**: `doubao-seedream-5-0-260128`
- **认证**: Bearer Token (在代码中硬编码)
- **参数**:
  ```json
  {
    "model": "doubao-seedream-5-0-260128",
    "prompt": "用户提示词 --ar 比例",
    "n": 2,
    "response_format": "url",
    "stream": false,
    "watermark": true
  }
  ```

## 💾 数据存储

### 对话存储 (localStorage)
```typescript
interface Conversation {
  id: string;           // 对话ID
  title: string;        // 对话标题
  color: string;        // 颜色标识
  timestamp: number;    // 时间戳
  messages: Message[];  // 消息列表
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  prompt?: string;      // 用户输入
  images?: string[];    // AI生成的图片URL列表
}
```

**存储机制**:
- 页面加载时从 `localStorage.getItem('conversations')` 读取历史对话
- 对话变化时自动保存到 `localStorage.setItem('conversations', JSON.stringify(conversations))`
- 点击历史对话时直接从存储加载，**不重新调用API**

## 🔧 开发命令

```bash
npm run dev        # 启动开发服务器 (localhost:3000)
npm run build      # 构建生产版本
npm run start      # 启动生产服务器
npm run lint       # 运行代码检查
npm run seed       # 运行种子数据脚本
```

## 🎨 页面结构

```
┌─────────────────────────────────────────────────────┐
│  Sidebar (导航栏)                                     │
│  ┌───┐                                              │
│  │图标│  灵感 / 生成 / 资产                            │
│  └───┘                                              │
├────────┬────────────────────────────────────────────┤
│ History│  Tab Content                                │
│ Panel  │  ┌──────────────────────────────────────┐   │
│        │  │                                      │   │
│ 历史对话│  │  灵感模块 / 生成模块 / 资产模块         │   │
│ 列表   │  │                                      │   │
│        │  │                                      │   │
│        │  └──────────────────────────────────────┘   │
└────────┴────────────────────────────────────────────┘
```

## ⚠️ 注意事项

1. **API Token**: 图像生成API的Bearer Token硬编码在 `generate-tab.tsx` 中，生产环境应移至环境变量
2. **数据库**: 当前使用SQLite本地数据库，生产环境建议切换至PostgreSQL/MySQL
3. **认证**: 当前支持用户名密码登录，JWT认证
4. **图片存储**: 图片URL直接存储在localStorage，未持久化到数据库

## 🔐 安全

- 密码使用bcryptjs加密存储
- JWT用于会话管理
- 管理员路由有访问控制
- 敏感操作需验证用户身份
