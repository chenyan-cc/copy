// 画布生图代理：服务端转发到用户配置的 OpenAI 兼容接口（chatgpt2api / OpenAI / 豆包 / 通义等），
// 避免浏览器直调自托管服务时的跨域限制
import { NextResponse } from 'next/server';
import { buildImagesUrl } from '@/components/canvas/canvas-generation';

// 生图耗时较长（gpt-image-2 可达数分钟），放宽超时
export const maxDuration = 300;

export async function POST(request: Request) {
  let body: { baseUrl?: string; apiKey?: string; model?: string; size?: string; prompt?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: { message: '请求体不是合法 JSON' } }, { status: 400 });
  }

  const { baseUrl, apiKey, model, size, prompt } = body;
  if (!baseUrl || !apiKey || !model || !prompt) {
    return NextResponse.json({ error: { message: '缺少 baseUrl / apiKey / model / prompt 参数' } }, { status: 400 });
  }

  try {
    const upstream = await fetch(buildImagesUrl(baseUrl), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        prompt,
        n: 1,
        size: size || '1024x1024',
        response_format: 'b64_json',
      }),
    });

    // 如果 b64_json 格式失败，尝试不带 response_format（兼容豆包等不支持该参数的服务）
    if (!upstream.ok) {
      const retryUpstream = await fetch(buildImagesUrl(baseUrl), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          prompt,
          n: 1,
          size: size || '1024x1024',
        }),
      });
      const retryText = await retryUpstream.text();
      return new NextResponse(retryText, {
        status: retryUpstream.status,
        headers: { 'Content-Type': retryUpstream.headers.get('content-type') || 'application/json' },
      });
    }

    // 原样透传上游状态码和响应体，让前端复用统一的错误解析
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: { 'Content-Type': upstream.headers.get('content-type') || 'application/json' },
    });
  } catch {
    return NextResponse.json(
      { error: { message: '接口无法访问，请检查 Base URL 是否正确、服务是否已启动' } },
      { status: 502 },
    );
  }
}
