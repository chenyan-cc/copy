import { connectorPresets, isConnectorPreset, validateMcpConfig } from './configuration';
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { designArguments, renderMasterGo, testMasterGo } from './mastergo';
import { getMcpConfig, saveMcpConfig, getConnection, markChecked, readCredential, removeConnection, saveConnection, setEnabled } from './storage';

const activeUsers = new Set<string>();

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function handleConnector(request: NextRequest) {
  const auth = requireAuth(request);
  if (auth.response) return auth.response;
  const { userId } = auth.payload;

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) return error('请重新登录', 401);

    if (request.method === 'GET') {
      const connection = await getConnection(userId);
      return NextResponse.json({
        mcpServers: await getMcpConfig(userId),
        connection: connection ? { enabled: Boolean(connection.enabled), checkedAt: connection.checkedAt } : null,
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (activeUsers.has(userId)) return error('已有连接器操作正在进行，请稍后重试', 409);
    activeUsers.add(userId);
    try {
      if (request.method === 'DELETE') {
        await removeConnection(userId);
        return NextResponse.json({ ok: true });
      }

      const body = await request.json().catch(() => null);
      if (!body || typeof body !== 'object') return error('请求格式错误', 400);

      if (body.action === 'installPreset') {
        const name = body.name;
        if (!isConnectorPreset(name)) return error('未知连接器', 400);
        const current = await getMcpConfig(userId);
        if (Object.prototype.hasOwnProperty.call(current, name)) {
          return NextResponse.json({ mcpServers: current });
        }
        const mcpServers = { ...current, [name]: { ...connectorPresets[name].config, disabled: true } };
        const validation = validateMcpConfig(mcpServers);
        if (validation) return error(validation, 400);
        await saveMcpConfig(userId, mcpServers);
        return NextResponse.json({ mcpServers });
      }

      if (body.action === 'saveService' || body.action === 'toggleService') {
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        if (!name || name.length > 120) return error('请输入 120 字以内的 MCP 名称', 400);
        const current = await getMcpConfig(userId);
        const exists = Object.prototype.hasOwnProperty.call(current, name);
        const toggling = body.action === 'toggleService';
        if (toggling || body.edit === true) {
          if (!exists) return error('此 MCP 配置已不存在', 404);
        } else if (exists) {
          return error('此 MCP 名称已存在，请从列表编辑', 409);
        }
        if (toggling && typeof body.disabled !== 'boolean') return error('开关状态无效', 400);
        const config = toggling ? { ...Object(current[name]), disabled: body.disabled } : body.config;
        const mcpServers = { ...current, [name]: config };
        const validation = validateMcpConfig(mcpServers);
        if (validation) return error(validation, 400);
        await saveMcpConfig(userId, mcpServers);
        return NextResponse.json({ mcpServers });
      }

      if (body.action === 'saveConfig') {
        const config = body.mcpServers;
        const validation = validateMcpConfig(config);
        if (validation) return error(validation, 400);
        await saveMcpConfig(userId, config);
        return NextResponse.json({ ok: true });
      }

      if (body.action === 'connect') {
        const token = typeof body.token === 'string' ? body.token.trim() : '';
        if (!token || token.length > 2048 || /\s/.test(token)) return error('请输入有效的 MasterGo 个人访问令牌', 400);
        await testMasterGo(token);
        await saveConnection(userId, token);
        return NextResponse.json({ ok: true });
      }

      if (body.action === 'toggle' && typeof body.enabled === 'boolean') {
        if (!await setEnabled(userId, body.enabled)) return error('请先连接 MasterGo', 404);
        return NextResponse.json({ ok: true });
      }

      const connection = await getConnection(userId);
      if (!connection) return error('请先在「连接器」中配置 MasterGo', 404);
      if (body.action === 'test') {
        await testMasterGo(readCredential(userId, connection.credential));
        await markChecked(userId, connection.credential);
        return NextResponse.json({ ok: true });
      }

      if (body.action === 'preview') {
        if (!connection.enabled) return error('请先在「连接器」中启用 MasterGo', 409);
        const args = designArguments(body.link);
        if (!args) return error('请输入 MasterGo 分享短链接，或包含图层 ID 的设计链接', 400);
        try {
          const image = await renderMasterGo(readCredential(userId, connection.credential), args);
          return NextResponse.json({ image }, { headers: { 'Cache-Control': 'no-store' } });
        } catch {
          return error('无法预览设计稿。请检查令牌权限、链接是否指向可见画板，或尝试较小的画板。', 502);
        }
      }
      return error('未知操作', 400);
    } finally {
      activeUsers.delete(userId);
    }
  } catch {
    return error('连接器服务暂不可用，请检查本地服务配置后重试', 503);
  }
}
