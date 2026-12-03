# 压缩 Tab

压缩功能的业务代码集中在此目录。项目其他位置只保留导航、页面挂载和 Next.js API 路由适配。

完整移植步骤请阅读 [MIGRATION.md](./MIGRATION.md)。移植时复制整个目录，并从 `@/压缩tab` 导入组件。

## 目录

- `index.ts`：客户端组件公开入口
- `compression-tab.tsx`：大文件压缩与批量压缩界面
- `components/`：压缩功能共享 UI 组件
- `server/`：仅服务端使用的 Tinify 接口公开入口和实现
- `utils/`：文件名、文件大小等无状态工具
- `types.ts`：压缩模块共享类型
- `adapters/`：复制到宿主项目的 Next.js 路由模板
- `.env.example`：不含密钥的环境变量模板
- `MIGRATION.md`：完整移植和验收说明

## 外部适配

- `app/page.tsx`：挂载压缩页面
- `components/sidebar.tsx`：左侧压缩入口
- `app/api/compress/batch/route.ts`：Next.js 路由适配器，实际实现位于 `server/tinify.ts`

API 密钥只允许配置在项目根目录 `.env.local`，不得写入本目录的客户端组件。不要将原项目的 `.env.local` 随模块交付。
