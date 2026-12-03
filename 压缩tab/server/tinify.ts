import { NextRequest, NextResponse } from 'next/server';

const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function compressWithTinify(request: NextRequest) {
  try {
    const apiKey = process.env.PANDA_COMPRESSION_API_KEY;
    const configuredUrl = process.env.PANDA_COMPRESSION_API_URL || 'https://api.tinify.com/shrink';
    const normalizedUrl = configuredUrl.startsWith('http') ? configuredUrl : `https://${configuredUrl}`;
    const parsedUrl = new URL(normalizedUrl);
    if (parsedUrl.pathname === '/' || parsedUrl.pathname === '') parsedUrl.pathname = '/shrink';
    const apiUrl = parsedUrl.toString();

    if (!apiKey) {
      return NextResponse.json({ error: '压缩服务尚未配置' }, { status: 503 });
    }

    if (!request.headers.get('content-type')?.includes('multipart/form-data')) {
      return NextResponse.json({ error: '请求必须包含图片文件' }, { status: 400 });
    }
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: '缺少图片文件' }, { status: 400 });
    }
    if (!supportedTypes.has(file.type)) {
      return NextResponse.json({ error: '仅支持 JPG、PNG 和 WebP' }, { status: 415 });
    }

    const authorization = `Basic ${Buffer.from(`api:${apiKey}`).toString('base64')}`;
    const shrinkResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: { Authorization: authorization, 'Content-Type': file.type },
      body: Buffer.from(await file.arrayBuffer()),
      cache: 'no-store',
    });

    const shrinkData = await shrinkResponse.json().catch(() => null) as { output?: { url?: string; size?: number; type?: string }; message?: string; error?: string } | null;
    if (!shrinkResponse.ok || !shrinkData?.output?.url) {
      return NextResponse.json(
        { error: shrinkData?.message || shrinkData?.error || '图片压缩失败' },
        { status: shrinkResponse.status || 502 },
      );
    }

    const outputResponse = await fetch(shrinkData.output.url, {
      headers: { Authorization: authorization },
      cache: 'no-store',
    });
    if (!outputResponse.ok) {
      return NextResponse.json({ error: '无法获取压缩结果' }, { status: 502 });
    }

    const output = await outputResponse.arrayBuffer();
    return new NextResponse(output, {
      status: 200,
      headers: {
        'Content-Type': shrinkData.output.type || outputResponse.headers.get('content-type') || file.type,
        'Content-Length': String(output.byteLength),
        'Cache-Control': 'no-store',
        'X-Original-Size': String(file.size),
        'X-Compressed-Size': String(output.byteLength),
      },
    });
  } catch (error) {
    console.error('Tinify compression failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: '压缩服务暂时不可用' }, { status: 500 });
  }
}
