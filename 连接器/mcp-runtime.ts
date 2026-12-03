import { createHash } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { connectorPresets } from './configuration';
import { getMcpConfig } from './storage';

const presets = Object.values(connectorPresets).flatMap(({ config }) => 'url' in config ? [config.url] : []);
const vibe = /^--url=http:\/\/(?:127\.0\.0\.1|localhost):([1-9]\d{0,4})\/?$/;

function transportFor(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const config = value as Record<string, unknown>;
  if (config.disabled === true) return null;
  if (config.command === 'npx' && Array.isArray(config.args)) {
    const [yes, pkg, option] = config.args;
    const port = typeof option === 'string' ? vibe.exec(option)?.[1] : undefined;
    if (config.args.length === 3 && yes === '-y' && ['@mastergo/vibe-mcp', '@mastergo/vibe-mcp@latest'].includes(pkg) && port && Number(port) <= 65535) {
      return new StdioClientTransport({ command: 'npx', args: [yes, pkg, `--url=http://127.0.0.1:${port}`], stderr: 'ignore' });
    }
    if (config.args.length === 3 && yes === '-y' && pkg === '@larksuiteoapi/lark-mcp' && option === 'mcp') {
      const env = config.env as Record<string, unknown> | undefined;
      if (typeof env?.APP_ID === 'string' && typeof env.APP_SECRET === 'string') {
        return new StdioClientTransport({ command: 'npx', args: [yes, pkg, option], env: { APP_ID: env.APP_ID, APP_SECRET: env.APP_SECRET }, stderr: 'ignore' });
      }
    }
    return null;
  }
  if (typeof config.url !== 'string') return null;
  const trusted = [...presets, ...(process.env.WORK_MCP_ALLOWED_URLS || '').split(',').map(url => url.trim()).filter(Boolean)];
  const url = new URL(config.url);
  if (url.protocol !== 'https:' || !trusted.includes(url.href) || url.username || url.password) return null;
  return new StreamableHTTPClientTransport(url, {
    requestInit: { headers: config.headers as HeadersInit | undefined },
    fetch: (input, init) => fetch(input, { ...init, redirect: 'error' }),
  });
}

async function withClient<T>(config: unknown, signal: AbortSignal, use: (client: Client) => Promise<T>) {
  const transport = transportFor(config);
  if (!transport) throw new Error('服务已停用、缺少凭据或传输配置未经服务器授权');
  const client = new Client({ name: 'pocket-painter', version: '1.0.0' });
  try {
    await client.connect(transport, { signal, timeout: 20000 });
    return await use(client);
  } finally {
    await client.close().catch(() => {});
    await transport.close().catch(() => {});
  }
}

function toolAlias(service: string, name: string) {
  return 'mcp_' + createHash('sha256').update(JSON.stringify([service, name])).digest('hex').slice(0, 32);
}

export async function configuredMcpTools(userId: string, signal: AbortSignal, requestedService?: string) {
  const configs = await getMcpConfig(userId);
  const names = Object.keys(configs).filter(name =>
    (requestedService === undefined || name === requestedService) &&
    (configs[name] as { disabled?: boolean } | null)?.disabled !== true
  );
  const unavailable: string[] = [];
  const groups = await Promise.all(names.map(async service => {
    const config = configs[service];
    try {
      const discoverySignal = AbortSignal.any([signal, AbortSignal.timeout(requestedService === undefined ? 12000 : 25000)]);
      return await withClient(config, discoverySignal, async client => {
        const tools = [];
        let cursor: string | undefined;
        let pages = 0;
        do {
          const page = await client.listTools(cursor ? { cursor } : {}, { signal: discoverySignal, timeout: 12000 });
          tools.push(...page.tools);
          cursor = page.nextCursor;
        } while (cursor && tools.length < 64 && ++pages < 8);
        return tools.slice(0, 64).map(tool => ({
          service, config, originalName: tool.name, readOnly: tool.annotations?.readOnlyHint === true,
          definition: {
            type: 'function',
            function: {
              name: toolAlias(service, tool.name),
              description: `[${service} · ${tool.name}] ${tool.description || ''}`.slice(0, 3000),
              parameters: tool.inputSchema,
            },
          },
        }));
      });
    } catch {
      signal.throwIfAborted();
      if (requestedService !== undefined) throw new Error(`${service} 连接失败，请检查启用状态、授权与服务地址。`);
      unavailable.push(service);
      return [];
    }
  }));
  return { tools: groups.flat().slice(0, 96), unavailable };
}

export async function invokeMcpTool(tool: Awaited<ReturnType<typeof configuredMcpTools>>['tools'][number], args: Record<string, unknown>, signal: AbortSignal) {
  return withClient(tool.config, signal, async client => {
    const result = await client.callTool({ name: tool.originalName, arguments: args }, undefined, { signal, timeout: 45000 });
    if (result.isError) throw new Error('MCP 工具返回错误');
    const content = Array.isArray(result.content) ? result.content.flatMap(item => item.type === 'text' && typeof item.text === 'string' ? [item.text] : []) : [];
    const output = JSON.stringify(result.structuredContent ?? content);
    return { service: tool.service, tool: tool.originalName, output: output.slice(0, 9000), truncated: output.length > 9000 };
  });
}
