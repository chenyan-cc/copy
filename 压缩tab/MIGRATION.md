# 压缩 Tab 移植说明

## 功能范围

- 大文件压缩：浏览器本地 JPG/WebP Canvas 编码与 PNG OxiPNG WASM 无损优化，支持预览缩放、滚轮缩放、拖拽查看和下载。
- 批量压缩：通过目标项目的 Next.js 服务端代理调用 Tinify API，支持自动队列、进度状态、失败重试、单张下载和全部下载。

JPG/WebP 会在用户设置的质量上限内逐档尝试，只有输出小于原图才提供下载。PNG 使用源自 Squoosh 的 OxiPNG WASM 编码器，在独立 Web Worker 中无损优化；PNG 原图直接送入编码器，避免 Canvas 重编码。超过 4000 万像素的 PNG 采用更轻的优化等级，保留原始宽高，不再按像素数拦截；处理超过两分钟会停止并保留原图。超大图片仍取决于设备可用内存。PNG 无质量滑块，若优化后仍未缩小，会提示改用 WebP，而不会把更大的结果当作压缩成功。

## 运行要求

- Next.js 14 或更高版本
- React 18 或更高版本
- TypeScript
- Tailwind CSS 3
- Next.js App Router
- 项目根目录支持 `@/*` 路径别名

模块需要安装 `@jsquash/oxipng@2.3.0`。WASM 随包在浏览器端加载，不需要部署独立压缩服务。

## 1. 复制模块

将整个 `压缩tab` 文件夹复制到目标项目根目录，不要只复制 `compression-tab.tsx`。

在目标项目安装 PNG 编码器：

```bash
npm install @jsquash/oxipng@2.3.0
```

```text
目标项目/
├── app/
├── 压缩tab/
│   ├── index.ts
│   ├── compression-tab.tsx
│   ├── png-optimizer.worker.ts
│   ├── types.ts
│   ├── components/
│   ├── utils/
│   ├── server/
│   └── adapters/
└── .env.local
```

## 2. 挂载页面

```tsx
import CompressionTab from '@/压缩tab';

export default function Page() {
  return <CompressionTab />;
}
```

组件需要一个有明确高度的父容器：

```tsx
<main className="h-screen overflow-hidden">
  <CompressionTab />
</main>
```

如果目标项目已有主 Tab，只需在其状态分支中渲染 `<CompressionTab />`。导航图标和切换状态属于宿主项目，不包含在模块内。

## 3. 添加批量压缩 API 路由

在目标项目创建：

```text
app/api/compress/batch/route.ts
```

复制 `adapters/next-app-router/route.ts.example` 的内容。目标项目前端固定请求 `/api/compress/batch`，如修改路由地址，也要同步修改 `compression-tab.tsx`。

## 4. 配置环境变量

参考 `.env.example`，在目标项目根目录 `.env.local` 中配置：

```env
PANDA_COMPRESSION_API_KEY=目标项目自己的Tinify密钥
PANDA_COMPRESSION_API_URL=https://api.tinify.com/shrink
```

不要复制原项目的 `.env.local`，不要把密钥放进客户端代码，也不要加 `NEXT_PUBLIC_` 前缀。修改后重启开发服务器。

## 5. Tailwind 扫描范围

确保目标项目的 `tailwind.config.ts` 包含根目录下的压缩模块：

```ts
content: [
  './app/**/*.{js,ts,jsx,tsx,mdx}',
  './components/**/*.{js,ts,jsx,tsx,mdx}',
  './压缩tab/**/*.{js,ts,jsx,tsx,mdx}',
]
```

模块内的关键响应式尺寸使用组件内 CSS，基础视觉仍依赖 Tailwind。未添加该扫描路径时，目标项目可能出现缺少间距、颜色或布局的问题。

## 6. 验收清单

1. 页面能在固定高度容器内正常显示两个子 Tab。
2. 大文件压缩可以上传、缩放、拖拽、压缩和下载；PNG 输出通过 OxiPNG WASM 无损优化。
3. 请求 `POST /api/compress/batch` 不返回 404。
4. 批量图片状态能从“压缩中”变为“已节省 xx%”。
5. 单张下载与全部下载可用。
6. 浏览器构建产物中不存在 Tinify API Key。
7. 小屏幕下页面不发生横向溢出。

## 隐私说明

- 大文件压缩：图片只在浏览器本地处理。
- 批量压缩：图片会发送到目标项目服务端，再转发给 Tinify。
- 宿主产品应向用户说明批量图片将由第三方云端服务处理。
