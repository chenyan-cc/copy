import type { AgentMessage, ToolCall } from './agent';
const names = ['read_mastergo', 'generate_image'];
export function validCalls(value: unknown): value is ToolCall[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 4 && value.every(call => call && typeof call.id === 'string' && call.id.length <= 120 && call.type === 'function' && (names.includes(call.function?.name) || /^mcp_[a-f0-9]{32}$/.test(call.function?.name)) && typeof call.function?.arguments === 'string' && call.function.arguments.length <= 16000) && new Set(value.map(call => call.id)).size === value.length;
}
export function validMessages(value: unknown): value is AgentMessage[] {
  if (!Array.isArray(value) || !value.length || value.length > 60 || JSON.stringify(value).length > 180000) return false;
  let pending: string[] = [];
  for (const message of value) {
    if (!message || !['user', 'assistant', 'tool'].includes(message.role) || (typeof message.content !== 'string' && message.content !== null) || (message.content?.length || 0) > 16000) return false;
    if (message.role === 'tool') {
      if (typeof message.tool_call_id !== 'string' || !pending.includes(message.tool_call_id)) return false;
      pending = pending.filter(id => id !== message.tool_call_id);
    } else {
      if (pending.length) return false;
      if (message.tool_calls !== undefined) {
        if (message.role !== 'assistant' || !validCalls(message.tool_calls)) return false;
        pending = message.tool_calls.map((call: ToolCall) => call.id);
      }
    }
  }
  return pending.length === 0;
}
export function toolDefinitions(mastergo: boolean, images: boolean) {
  const tools = [];
  if (mastergo) tools.push({ type: 'function', function: { name: 'read_mastergo', description: '读取用户提供的 MasterGo 画板，作为后续图片生成的参考。', parameters: { type: 'object', properties: { link: { type: 'string', description: '用户给出的 mastergo.com 画板链接' } }, required: ['link'], additionalProperties: false } } });
  if (images) tools.push({ type: 'function', function: { name: 'generate_image', description: '根据创作提示词生成图片，自动使用当前参考图。每轮任务最多调用一次。', parameters: { type: 'object', properties: { prompt: { type: 'string' }, use_reference: { type: 'boolean', description: '是否沿用本次附件或最近图片作为参考，默认 true' }, count: { type: 'integer', minimum: 1, maximum: 4 }, ratio: { type: 'string', enum: ['1:1', '16:9', '9:16', '3:4', '4:3'] } }, required: ['prompt'], additionalProperties: false } } });
  return tools;
}
