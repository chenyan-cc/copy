import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: 获取共享收藏图片（所有用户可见）
export async function GET() {
  try {
    const collectedImages = await prisma.collectedImage.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ data: collectedImages });
  } catch (error) {
    console.error('Get collected images error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// POST: 添加共享收藏图片（仅管理员）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url, title, prompt, model, ratio, userId } = body;

    if (!url || !title || !prompt) {
      return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
    }

    // 检查用户是否为管理员
    if (userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        return NextResponse.json({ error: '无权限' }, { status: 403 });
      }
    }

    const collectedImage = await prisma.collectedImage.create({
      data: {
        url,
        title,
        prompt,
        model: model || '即梦4.0',
        ratio: ratio || '3:4',
        createdBy: userId || 'system',
      },
    });

    return NextResponse.json({ data: collectedImage });
  } catch (error) {
    console.error('Create collected image error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// DELETE: 删除共享收藏图片
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const userId = searchParams.get('userId');

    if (!id) {
      return NextResponse.json({ error: '缺少ID参数' }, { status: 400 });
    }

    // 检查用户是否为管理员
    if (userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.role !== 'ADMIN') {
        return NextResponse.json({ error: '无权限' }, { status: 403 });
      }
    }

    await prisma.collectedImage.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete collected image error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
