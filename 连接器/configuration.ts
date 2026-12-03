/** Validates saved configuration without contacting or executing any MCP server. */
export function validateMcpConfig(config: unknown): string | null {
  if (!config || typeof config !== 'object' || Array.isArray(config) || JSON.stringify(config).length > 65536 || Object.keys(config).length > 50) return '配置须为对象，最多 50 个服务、64 KB';
  for (const [name, value] of Object.entries(config)) {
    if (!name.trim() || !value || typeof value !== 'object' || Array.isArray(value)) return '服务名称和配置无效';
    const item = value as Record<string, unknown>;
    if (item.disabled !== undefined && typeof item.disabled !== 'boolean') return 'disabled 须为布尔值';
    if (item.command !== undefined && (typeof item.command !== 'string' || !item.command.trim())) return 'command 须为非空字符串';
    if (item.args !== undefined && (!Array.isArray(item.args) || !item.args.every(arg => typeof arg === 'string'))) return 'args 须为字符串数组';
    if (item.env !== undefined && (!item.env || typeof item.env !== 'object' || Array.isArray(item.env) || !Object.values(item.env).every(v => typeof v === 'string'))) return 'env 须为字符串键值对';
    if (item.headers !== undefined && (!item.headers || typeof item.headers !== 'object' || Array.isArray(item.headers) || !Object.values(item.headers).every(v => typeof v === 'string'))) return 'headers 须为字符串键值对';
    if (!item.command) {
      try { const url = new URL(String(item.url)); if (!['https:', 'http:'].includes(url.protocol)) throw new Error(); }
      catch { return '远程服务须提供有效的 HTTP 或 HTTPS URL'; }
    }
  }
  return null;
}

export const connectorPresets = {
  Figma: { config: { url: 'https://mcp.figma.com/mcp' }, authorization: '需要 Figma 账号授权与受支持的 MCP 客户端。' },
  飞书: { config: { command: 'npx', args: ['-y', '@larksuiteoapi/lark-mcp', 'mcp'] }, authorization: '需要在飞书开放平台创建应用并配置 APP_ID 和 APP_SECRET。' },
  Notion: { config: { url: 'https://mcp.notion.com/mcp' }, authorization: '需要 Notion 工作区 OAuth 授权。' },
  'Google Drive': { config: { url: 'https://drivemcp.googleapis.com/mcp/v1' }, authorization: '需要启用 Drive MCP API 并配置 Google OAuth 授权。' },
  GitHub: { config: { url: 'https://api.githubcopilot.com/mcp/' }, authorization: '需要 GitHub OAuth 授权或有相应权限的个人访问令牌。' },
} as const;

export function isConnectorPreset(name: unknown): name is keyof typeof connectorPresets {
  return typeof name === 'string' && Object.prototype.hasOwnProperty.call(connectorPresets, name);
}
