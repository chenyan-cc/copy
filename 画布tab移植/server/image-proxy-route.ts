import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  try {
    const url = request.nextUrl.searchParams.get('url') || '';
    if (!/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: '缺少有效图片地址' }, { status: 400 });
    }

    const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
    if (!response.ok) {
      return NextResponse.json({ error: `图片下载失败（${response.status}）` }, { status: response.status });
    }

    const contentType = response.headers.get('content-type') || 'image/png';
    if (!contentType.startsWith('image/')) {
      return NextResponse.json({ error: '目标地址不是图片' }, { status: 400 });
    }

    return new NextResponse(new Uint8Array(await response.arrayBuffer()), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('[image-proxy]', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '图片代理失败' },
      { status: 500 },
    );
  }
}
