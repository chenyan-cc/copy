import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const category = req.nextUrl.searchParams.get('category') || 'image';

    const models = await prisma.modelConfig.findMany({
      where: {
        category,
        enabled: true,
      },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        name: true,
        key: true,
        description: true,
        category: true,
      },
    });

    return NextResponse.json({ data: models });
  } catch (error) {
    console.error('Get models error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
