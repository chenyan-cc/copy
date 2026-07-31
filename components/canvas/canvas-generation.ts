// 画布生图服务：配置了 API Key 时走 OpenAI 兼容接口（支持 chatgpt2api 等自托管服务），
// 未配置时兜底 Pollinations 免费服务；请求经本地 /api/canvas-image 代理转发避免跨域

export type GenerationConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  size: string;
};

export const GENERATION_CONFIG_KEY = 'jimeng-canvas:gen-config';

export const defaultGenerationConfig: GenerationConfig = {
  baseUrl: '',
  apiKey: '',
  model: '',
  size: '1024x1024',
};

export function loadGenerationConfig(): GenerationConfig {
  try {
    const raw = localStorage.getItem(GENERATION_CONFIG_KEY);
    if (raw) return { ...defaultGenerationConfig, ...JSON.parse(raw) };
  } catch {
    // 配置损坏时回退默认
  }
  return defaultGenerationConfig;
}

export function saveGenerationConfig(config: GenerationConfig) {
  localStorage.setItem(GENERATION_CONFIG_KEY, JSON.stringify(config));
}

// Base URL、API Key、模型都填了才算启用正式接口
export function isApiConfigured(config: GenerationConfig) {
  return Boolean(config.baseUrl.trim() && config.apiKey.trim() && config.model.trim());
}

// baseUrl 已带版本号（/v1、/v1beta 等）时直接拼接，否则补 /v1（服务端代理路由也在用）
export function buildImagesUrl(baseUrl: string) {
  const base = baseUrl.trim().replace(/\/+$/, '');
  return /\/v\d+[a-z]*$/i.test(base) ? `${base}/images/generations` : `${base}/v1/images/generations`;
}

function statusErrorMessage(status: number) {
  if (status === 401 || status === 403) return '鉴权失败，请检查 API Key 或模型权限';
  if (status === 404) return '接口地址不存在（404），请检查 Base URL 和模型名称';
  if (status === 429) return '请求被限流或额度不足，请稍后重试';
  return `请求失败（HTTP ${status}），请检查 Base URL 与 API Key`;
}

// 出图后压缩为 jpeg 再入库，避免 base64 原图撑爆 localStorage
async function compressDataUrl(dataUrl: string, maxEdge = 1280, quality = 0.85): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// 调 OpenAI 兼容 /images/generations，返回可直接展示/持久化的图片地址；
// 经本地服务端代理转发，兼容 chatgpt2api 等不允许浏览器跨域直调的自托管服务
export async function generateImageByApi(config: GenerationConfig, prompt: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch('/api/canvas-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl: config.baseUrl.trim(),
        apiKey: config.apiKey.trim(),
        model: config.model.trim(),
        size: config.size || '1024x1024',
        prompt,
      }),
    });
  } catch {
    throw new Error('生图请求发送失败，请检查网络后重试');
  }

  if (!response.ok) {
    let message = '';
    try {
      const payload = await response.json();
      message = payload?.error?.message || payload?.msg || payload?.message || '';
    } catch {
      // 响应体不是 JSON 时用状态码提示
    }
    throw new Error(message || statusErrorMessage(response.status));
  }

  const payload = await response.json();
  const item = payload?.data?.[0] || payload?.images?.[0] || payload?.output?.data?.[0];
  if (item?.b64_json) return compressDataUrl(`data:image/png;base64,${item.b64_json}`);
  if (item?.url) return item.url as string;
  // 兼容豆包等返回格式
  if (payload?.output?.data?.[0]?.url) return payload.output.data[0].url;
  if (payload?.output?.data?.[0]?.b64_json) return compressDataUrl(`data:image/png;base64,${payload.output.data[0].b64_json}`);
  throw new Error('接口没有返回图片，请检查模型是否支持文生图');
}

// 免费兜底：Pollinations 同步出图，直接返回 URL 由 img 加载
export function buildPollinationsUrl(prompt: string, width = 768, height = 432) {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&seed=${Math.floor(Math.random() * 1e9)}`;
}
