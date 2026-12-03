import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdtemp, readFile, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const renderTool = 'mcp__renderLayers';

async function withMasterGo<T>(token: string, run: (client: Client, directory: string) => Promise<T>) {
  const directory = await mkdtemp(path.join(tmpdir(), 'pocket-mastergo-'));
  const client = new Client({ name: 'pocket-painter', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(process.cwd(), 'node_modules/@mastergo/magic-mcp/dist/index.js'), '--url=https://mastergo.com'],
    cwd: directory,
    env: { MG_MCP_TOKEN: token, MG_OUTPUT_ROOT: directory },
    stderr: 'ignore',
  });

  try {
    await client.connect(transport, { timeout: 8000 });
    return await run(client, directory);
  } finally {
    try {
      await transport.close();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}

export async function testMasterGo(token: string) {
  await withMasterGo(token, async client => {
    const { tools } = await client.listTools({}, { timeout: 8000 });
    if (!tools.some(tool => tool.name === renderTool)) throw new Error('Missing render tool');
  });
}

export function designArguments(input: unknown): Record<string, string> | null {
  if (typeof input !== 'string' || input.length > 2048) return null;
  try {
    const url = new URL(input.trim());
    if (url.origin !== 'https://mastergo.com' || url.username || url.password) return null;
    if (/^\/goto\/[\w-]+\/?$/.test(url.pathname)) {
      return { shortLink: url.origin + url.pathname };
    }
    const fileId = url.pathname.match(/^\/file\/([\w-]+)\/?$/)?.[1];
    const layerId = url.searchParams.get('layer_id');
    if (fileId && layerId && /^[\w:-]{1,128}$/.test(layerId)) return { fileId, layerId };
    return null;
  } catch {
    return null;
  }
}

export async function renderMasterGo(token: string, args: Record<string, string>) {
  return withMasterGo(token, async (client, directory) => {
    const result = await client.callTool({
      name: renderTool,
      arguments: { ...args, imageFormat: 'PNG', format: 'json', outDir: '.' },
    }, undefined, { timeout: 45000 });
    if (result.isError || !Array.isArray(result.content)) throw new Error('MasterGo render failed');
    const entry = result.content.find(item => item.type === 'text');
    if (!entry || typeof entry.text !== 'string') throw new Error('Missing render result');
    const asset = JSON.parse(entry.text).assets?.[0];
    if (typeof asset?.filePath !== 'string') throw new Error('Missing render asset');

    const root = await realpath(directory);
    const file = await realpath(path.resolve(root, asset.filePath));
    if (!file.startsWith(root + path.sep)) throw new Error('Invalid asset location');
    const info = await stat(file);
    if (!info.isFile() || info.size > 8 * 1024 * 1024) throw new Error('Invalid asset size');
    const image = await readFile(file);
    if (image.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('Invalid PNG');
    return `data:image/png;base64,${image.toString('base64')}`;
  });
}
