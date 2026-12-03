import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

const colorPalette = ['#4CAF50', '#8B6914', '#2196F3', '#FF9800', '#9C27B0', '#E91E63', '#00BCD4', '#607D8B'];

// GET: 获取当前用户的历史生成记录（以对话形式返回）
export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;
  const userId = auth.payload.userId;

  try {
    const generations = await prisma.generation.findMany({
      where: { userId, type: 'IMAGE' },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const conversations = generations.map((g, index) => {
      const params = (g.parameters as any) || {};
      let images: string[] = [];
      try {
        images = g.result ? JSON.parse(g.result) : [];
      } catch {}

      const rawMessages = params.messages || [
        { id: '1', role: 'user', prompt: g.prompt },
        { id: '2', role: 'assistant', images },
      ];

      // 修复：历史对话中不应有 loading 状态，将 undefined/null images 转为空数组
      const messages = rawMessages.map((m: any) => {
        if (m.role === 'assistant' && (m.images === undefined || m.images === null)) {
          return { ...m, images: [] };
        }
        return m;
      });

      return {
        id: g.id,
        dbId: g.id,
        title: params.title || g.prompt.substring(0, 50),
        color: params.color || colorPalette[index % colorPalette.length],
        timestamp: new Date(g.createdAt).getTime(),
        messages,
      };
    });

    return NextResponse.json({ data: conversations });
  } catch (error) {
    console.error('Get generations error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// POST: 创建新的生成记录
export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;
  const userId = auth.payload.userId;

  try {
    const body = await request.json();
    const { prompt, result, parameters } = body;

    const generation = await prisma.generation.create({
      data: {
        userId,
        type: 'IMAGE',
        prompt: prompt || '',
        result: result && result.length > 0 ? JSON.stringify(result) : null,
        status: result && result.length > 0 ? 'COMPLETED' : 'PROCESSING',
        parameters: parameters || {},
      },
    });

    return NextResponse.json({ data: generation }, { status: 201 });
  } catch (error) {
    console.error('Create generation error:', error);
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}

// PATCH: 更新生成记录
export async function PATCH(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;
  const userId = auth.payload.userId;

  try {
    const body = await request.json();
    const { id, prompt, result, status, parameters } = body;

    if (!id) {
      return NextResponse.json({ error: '缺少记录ID' }, { status: 400 });
    }

    const existing = await prisma.generation.findFirst({ where: { id, userId } });
    if (!existing) {
      return NextResponse.json({ error: '记录不存在' }, { status: 404 });
    }

    const generation = await prisma.generation.update({
      where: { id },
      data: {
        ...(prompt !== undefined && { prompt }),
        ...(result !== undefined && { result: JSON.stringify(result) }),
        ...(status !== undefined && { status }),
        ...(parameters !== undefined && { parameters }),
      },
    });

    return NextResponse.json({ data: generation });
  } catch (error) {
    console.error('Update generation error:', error);
    return NextResponse.json({ error: '更新失败' }, { status: 500 });
  }
}

// DELETE: 删除生成记录
export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;
  const userId = auth.payload.userId;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: '缺少记录ID' }, { status: 400 });
    }

    const existing = await prisma.generation.findFirst({ where: { id, userId } });
    if (!existing) {
      return NextResponse.json({ error: '记录不存在' }, { status: 404 });
    }

    await prisma.generation.delete({ where: { id } });
    return NextResponse.json({ message: '删除成功' });
  } catch (error) {
    console.error('Delete generation error:', error);
    return NextResponse.json({ error: '删除失败' }, { status: 500 });
  }
}
