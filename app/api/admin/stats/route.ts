import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;

  const [
    totalUsers,
    totalGenerations,
    totalFiles,
    totalLogs,
    recentUsers,
    recentGenerations,
    recentFiles,
    generationsByStatus,
    filesByType,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.generation.count(),
    prisma.file.count(),
    prisma.log.count(),
    prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
      },
    }),
    prisma.generation.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { username: true } },
      },
    }),
    prisma.file.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { username: true } },
      },
    }),
    prisma.generation.groupBy({
      by: ['status'],
      _count: true,
    }),
    prisma.file.groupBy({
      by: ['type'],
      _count: true,
    }),
  ]);

  return NextResponse.json({
    data: {
      stats: {
        totalUsers,
        totalGenerations,
        totalFiles,
        totalLogs,
      },
      recent: {
        users: recentUsers,
        generations: recentGenerations,
        files: recentFiles,
      },
      charts: {
        generationsByStatus,
        filesByType,
      },
    },
  });
}
