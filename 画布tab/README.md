# 可移植画布 Tab 模块

这个目录承载“画布首页 Tab + 画布详情页”的核心实现，目标是后续可以整体复制到其它项目里继续使用。

如果只是想快速知道“哪些文件要给对方”，先看 `移植文件清单.md`。

给接入方 Agent 的第一句话建议：

```text
请先完整阅读 画布tab/README.md，然后按“接入方 Agent 执行步骤”完成迁移。
```

## 一句话结论

基础画布能力复制 `画布tab/` 即可开始接入。

如果要完整保留 AI 生图、扩图、高清、一键抠图、高质量体验，还需要目标项目补齐对应后端接口、Python 依赖和环境变量。

## 当前模块能力

- 画布项目列表
- 新建空白画布
- 最近项目封面、重命名、删除
- 画布详情页
- tldraw 无限画布
- 本地图片上传
- 导入资产弹窗
- 添加画板
- 添加文字
- 复制粘贴
- 导出 PNG
- 底部生成输入框
- 参考图添加到对话
- 扩图入口
- 高清入口
- 一键抠图
- 本地 BiRefNet Lite 抠图
- remove.bg 高质量体验
- 高质量体验每月 50 次本地计数

## 推荐迁移清单

复制整个目录：

```text
画布tab/
├── canvas-editor.tsx
├── canvas-editor.css
├── canvas-tab.tsx
├── index.ts
├── rembg_remove.py
├── requirements-rembg.txt
├── server/
│   ├── image-proxy-route.ts
│   └── rembg-route.ts
└── README.md
```

不要复制这些运行缓存：

```text
画布tab/.venv/
画布tab/.models/
画布tab/.tmp/
```

这些目录会在目标项目里重新创建。当前本地 `.models` 里的 `birefnet-general-lite.onnx` 是运行缓存，不建议作为迁移源码包交付。

## 接入方 Agent 执行步骤

### 1. 判断目标技术栈

如果目标项目是 Next.js App Router，按本文档直接接入。

如果不是 Next.js，需要把以下接口改写成目标框架的路由写法：

- `/api/rembg`
- `/api/image-proxy`
- `/api/generate`
- `/api/models?category=image`

### 2. 复制文件夹

把整个 `画布tab/` 放到目标项目合适位置。

建议保持目录名不变，减少路径调整成本。

### 3. 安装前端依赖

```bash
npm install --save-exact tldraw@5.3.2
npm install @icon-park/react
```

目标项目需要 React 18 或 React 19。

### 4. 创建画布详情页路由

Next.js App Router 示例：

```tsx
import { PortableCanvasEditor } from '@/画布tab';

export default function CanvasDetailPage() {
  return <PortableCanvasEditor />;
}
```

推荐路径：

```text
app/canvas/[id]/page.tsx
```

`projectId` 可省略。省略时组件会读取当前 URL 最后一段作为画布 ID。

也可以显式传入：

```tsx
<PortableCanvasEditor projectId="your-project-id" />
```

### 5. 接入画布首页 Tab

```tsx
import { CanvasTab } from '@/画布tab';

export default function Page() {
  return <CanvasTab />;
}
```

如果目标项目已有自己的生图输入组件，可以传入：

```tsx
<CanvasTab GenerationComposer={YourGenerationComponent} />
```

这样 `canvas-tab.tsx` 不需要依赖当前项目里的 `@/components/generation-component`。

### 6. 创建一键抠图 API

Next.js App Router 项目中，创建：

```text
app/api/rembg/route.ts
```

内容可以直接复制：

```text
画布tab/server/rembg-route.ts
```

### 7. 创建图片代理 API

Next.js App Router 项目中，创建：

```text
app/api/image-proxy/route.ts
```

内容可以直接复制：

```text
画布tab/server/image-proxy-route.ts
```

这个接口用于把外链图片转成同源可读图片数据，避免 tldraw 或浏览器在读取临时外链、跨域图片时出现：

```text
TypeError: Failed to fetch
```

画布中的“添加到对话”“扩图”“高清”“一键抠图”都可能依赖它。

### 8. 安装 Python 抠图依赖

```bash
python3 -m venv 画布tab/.venv
画布tab/.venv/bin/pip install -r 画布tab/requirements-rembg.txt
```

首次使用模型时会自动下载到：

```text
画布tab/.models/
```

当前支持：

- `birefnet-general-lite`：本地默认模型，通用抠图更稳，但 CPU 推理较慢。
- `remove-bg`：云端高质量体验，需要 remove.bg API Key。

### 9. 配置环境变量

如果需要“高质量体验”，在目标项目根目录配置：

```env
REMOVE_BG_API_KEY=你的_remove.bg_API_Key
```

建议放在 `.env.local`。

配置完成后需要重启本地服务。

### 10. 接入 AI 生图接口

画布底部模型选择会调用：

```text
GET /api/models?category=image
```

目标项目需要返回可用图片模型列表。

推荐响应：

```json
{
  "data": [
    {
      "key": "doubao-seedream-5-0-260128",
      "name": "Seedream 5.0"
    }
  ]
}
```

画布底部生成、扩图、高清入口会调用：

```text
POST /api/generate
```

目标项目需要提供等价接口。

请求体：

```json
{
  "prompt": "提示词",
  "count": 1,
  "ratio": "1:1",
  "resolution": "高清 2K",
  "model": "可选模型 key",
  "referenceImageUrl": "可选参考图，可以是 URL 或 data:image/png;base64,..."
}
```

成功响应：

```json
{
  "images": ["https://..."]
}
```

失败响应：

```json
{
  "error": "错误信息"
}
```

注意：不同图像模型的图生图协议不一样。目标项目需要根据模型能力适配：

- URL 输入
- base64 image 输入
- file image 输入
- file_id 输入

当前模块前端会尽量把画布里的选中图片转成 `data:image/png;base64,...`，便于支持 base64 的模型使用。

高清入口会在前端把模型返回图与原透明 PNG 的 alpha 通道重新合成，最终插回画布的是透明 PNG。普通图生图模型不等于专门超分模型；如果源图是低清 preview，主体高清效果取决于目标模型本身的图像增强能力。

### 11. 验证功能

迁移后按顺序验收：

1. 首页能看到画布 Tab。
2. 点击“新建空白画布”能打开新画布详情页。
3. 最近项目能显示、重命名、删除。
4. 画布详情页能正常加载 tldraw。
5. 本地上传图片能显示在画布中。
6. 添加文字可编辑。
7. 添加画板后尺寸正确。
8. 复制粘贴可用。
9. 导出 PNG 可用。
10. 一键抠图本地模型可用。
11. 配置 `REMOVE_BG_API_KEY` 后，高质量体验可用。
12. 每月 50 次剩余次数显示正确。
13. `/api/image-proxy` 接好后，外链图片添加到对话、高清透明 PNG 合成不报 `Failed to fetch`。
14. `/api/models?category=image` 接好后，模型下拉可用。
15. `/api/generate` 接好后，底部生图可用。
16. 目标模型支持图生图后，扩图和高清可用。

## 组件 API

### PortableCanvasEditor

```tsx
<PortableCanvasEditor
  projectId="your-project-id"
  initialTitle="未命名项目"
  onBack={() => {}}
/>
```

参数：

- `projectId`：画布文档 ID，也是持久化隔离键。
- `initialTitle`：找不到已有项目时使用的初始名称。
- `onBack`：宿主项目自定义返回行为；省略时调用 `window.history.back()`。

### CanvasTab

```tsx
<CanvasTab
  onNavigateToGenerate={(data) => {}}
  GenerationComposer={YourGenerationComponent}
/>
```

参数：

- `onNavigateToGenerate`：点击灵感/生成入口时通知宿主项目。
- `GenerationComposer`：可选，宿主项目自己的生成输入组件。

## 后端接口约定

### 一键抠图 `/api/rembg`

请求：

```json
{
  "image": "data:image/png;base64,...",
  "model": "birefnet-general-lite"
}
```

支持模型：

```text
birefnet-general-lite
remove-bg
```

响应：

```text
透明 PNG 二进制
```

如果返回 header：

```text
X-Rembg-Provider: remove-bg-preview
```

前端会把“高质量体验”月度次数 +1。

当前高质量体验 remove.bg 参数：

```text
size=preview
format=png
```

如果 remove.bg 失败，会 fallback 到本地 `birefnet-general-lite`。

### 图片代理 `/api/image-proxy`

请求：

```text
GET /api/image-proxy?url=https%3A%2F%2Fexample.com%2Fimage.png
```

响应：

```text
图片二进制
```

用途：

- 外链图片转同源可读图片。
- 避免 tldraw 导出/读取外链图片时触发 `Failed to fetch`。
- 支持高清后透明 PNG 合成读取模型返回图。

### AI 生图 `/api/generate`

请求和响应见上方“接入 AI 生图接口”。

### 模型列表 `/api/models?category=image`

请求和响应见上方“接入 AI 生图接口”。

## 数据存储

本模块默认使用浏览器本地存储：

- tldraw 画布文档和资产：由 tldraw persistence key 保存。
- 项目列表、标题、封面：`localStorage.canvasProjects`
- 高质量体验次数：`localStorage.highQualityCutoutMonthlyUsage`
- 抠图模型选择：`localStorage.selectedRembgModelV2`

高质量体验次数格式：

```json
{
  "month": "2026-09",
  "used": 3
}
```

每月限制 50 次，跨月自动重置。

## 目录职责

- `canvas-editor.tsx`：画布详情页、tldraw 集成、上传/导入资产/画板/文字/生成/扩图/高清/一键抠图。
- `canvas-editor.css`：画布详情页 UI 样式。
- `canvas-tab.tsx`：画布首页 Tab、最近项目、新建项目、重命名/删除。
- `index.ts`：统一导出。
- `rembg_remove.py`：本地 rembg 推理脚本。
- `requirements-rembg.txt`：Python 依赖。
- `server/rembg-route.ts`：Next.js `/api/rembg` 迁移模板。
- `server/image-proxy-route.ts`：Next.js `/api/image-proxy` 迁移模板。

## 常见问题

### 画布详情页一直加载

检查：

- `tldraw` 是否安装。
- React 版本是否满足。
- 是否存在多个 tldraw 版本。
- 目标项目是否正确加载 `canvas-editor.css`。

### 一键抠图很慢

`birefnet-general-lite` 在 CPU 上可能较慢。

也可以接入 `remove-bg` 高质量体验。

### 高质量体验不可用

检查：

- 是否配置 `REMOVE_BG_API_KEY`。
- 配置后是否重启服务。
- remove.bg 账号是否还有额度。

### 图片读取出现 Failed to fetch

检查：

- 是否创建了 `/api/image-proxy`。
- `画布tab/server/image-proxy-route.ts` 是否已复制到目标项目的 `app/api/image-proxy/route.ts`。
- 目标图片 URL 是否仍然有效。

### 扩图不可用

扩图依赖目标项目的 `/api/generate` 是否真正支持图生图/扩图。

如果模型只支持公网 URL，不支持 base64 或 file image，则画布里的本地图片可能不能直接使用。

推荐目标项目为模型适配以下能力字段：

```ts
imageInputType: 'url' | 'base64' | 'file' | 'file_id' | 'none'
```

然后根据模型能力选择正确协议。

### 高清后透明 PNG 有白边或主体不够清晰

当前高清入口会保留原透明 PNG 的 alpha 通道，避免模型返回白底图。

但要注意：

- 如果原图来自 remove.bg `preview`，透明边缘本身就是低清的。
- 普通图生图模型可能会重绘主体，不一定等同于专门超分。
- 如果需要稳定高清透明图，优先使用 remove.bg `full/auto` 或接入专门的超分/高清修复接口。

### 生产环境注意事项

- tldraw 生产环境可能需要 license key，请按 tldraw 当前许可政策配置。
- `birefnet-general-lite` 在 CPU 上较慢；云函数部署时注意超时和内存。
- remove.bg 会消耗 API 次数，不要把 `REMOVE_BG_API_KEY` 写到前端代码。
- `.venv`、`.models`、`.tmp` 不建议提交到仓库。
