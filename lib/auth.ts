import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export interface AuthPayload {
  userId: string;
  role: string;
}

export function generateToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AuthPayload;
  } catch {
    return null;
  }
}

export function getAuthFromRequest(request: NextRequest): AuthPayload | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7);
  return verifyToken(token);
}

export function requireAuth(request: NextRequest): { payload: AuthPayload; response?: NextResponse } {
  const payload = getAuthFromRequest(request);
  if (!payload) {
    return { payload: null as any, response: NextResponse.json({ error: '未授权' }, { status: 401 }) };
  }
  return { payload };
}

export function requireAdmin(request: NextRequest): { payload: AuthPayload; response?: NextResponse } {
  const result = requireAuth(request);
  if (result.response) return result;
  if (result.payload.role !== 'ADMIN') {
    return { payload: result.payload, response: NextResponse.json({ error: '需要管理员权限' }, { status: 403 }) };
  }
  return result;
}

export { JWT_SECRET };
