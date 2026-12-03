import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const category = req.nextUrl.searchParams.get('category');
    const where: any = {};
    if (category) {
      where.category = category;
    }

    const models = await prisma.modelConfig.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    return NextResponse.json({ data: models });
  } catch (error) {
    console.error('Get models error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const body = await req.json();
    const { name, key, description, category, order, enabled, apiKey, apiUrl } = body;

    if (!name || !key) {
      return NextResponse.json({ error: '名称和标识不能为空' }, { status: 400 });
    }

    const model = await prisma.modelConfig.create({
      data: {
        name,
        key,
        description: description || '',
        category: category || 'image',
        order: order || 0,
        enabled: enabled !== false,
        apiKey: apiKey || null,
        apiUrl: apiUrl || null,
      },
    });

    return NextResponse.json({ data: model });
  } catch (error) {
    console.error('Create model error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const body = await req.json();
    const { id, name, key, description, category, order, enabled, apiKey, apiUrl } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID不能为空' }, { status: 400 });
    }

    const model = await prisma.modelConfig.update({
      where: { id },
      data: {
        name,
        key,
        description,
        category,
        order,
        enabled,
        apiKey,
        apiUrl,
      },
    });

    return NextResponse.json({ data: model });
  } catch (error) {
    console.error('Update model error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: '无权限' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID不能为空' }, { status: 400 });
    }

    await prisma.modelConfig.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete model error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
