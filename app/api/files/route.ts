import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { FileType } from '@prisma/client';

export async function POST(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const fileType = (formData.get('type') as string) || 'OTHER';

    if (!file) {
      return NextResponse.json({ error: '没有文件' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    const filename = `${Date.now()}-${file.name.replace(/\s/g, '-')}`;
    const filePath = path.join('uploads', filename);
    const fullPath = path.join(process.cwd(), 'public', filePath);

    await writeFile(fullPath, buffer);

    const fileRecord = await prisma.file.create({
      data: {
        userId: auth.payload.userId,
        filename,
        originalName: file.name,
        path: `/uploads/${filename}`,
        size: buffer.length,
        mimeType: file.type || 'application/octet-stream',
        type: (Object.values(FileType) as string[]).includes(fileType) ? fileType as FileType : FileType.OTHER,
      },
    });

    return NextResponse.json({ data: fileRecord });
  } catch (error) {
    console.error('上传错误:', error);
    return NextResponse.json({ error: '上传失败' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '10');
  const skip = (page - 1) * limit;

  const where: any = { userId: auth.payload.userId };

  const [files, total] = await Promise.all([
    prisma.file.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.file.count({ where }),
  ]);

  return NextResponse.json({
    data: files,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function DELETE(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get('fileId');

    if (!fileId) {
      return NextResponse.json({ error: '缺少文件ID' }, { status: 400 });
    }

    const file = await prisma.file.findUnique({
      where: { id: fileId },
    });

    if (!file || file.userId !== auth.payload.userId) {
      return NextResponse.json({ error: '文件不存在' }, { status: 404 });
    }

    await prisma.file.delete({
      where: { id: fileId },
    });

    return NextResponse.json({ message: '删除成功' });
  } catch (error) {
    return NextResponse.json({ error: '删除失败' }, { status: 500 });
  }
}
