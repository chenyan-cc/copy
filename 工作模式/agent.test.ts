import assert from 'node:assert/strict';
import { runAgent, type AgentReply, type AgentServices, type ToolCall } from './agent';
import { validMessages, validCalls, toolDefinitions } from './agent-protocol';
import { createSession, type WorkMessage } from './types';
const call = (name: string, args: object, id = 'call1'): ToolCall => ({ id, type: 'function', function: { name, arguments: JSON.stringify(args) } });
async function main() {
 const session = { ...createSession(), mastergo: true, model: 'mock' };
 const calls: string[] = [];
 let generated: any;
 const reports: Partial<WorkMessage>[] = [];
 const replies: AgentReply[] = [
  { text: '我会先读取画板，再生成海报。', toolCalls: [call('read_mastergo', { link: 'https://mastergo.com/goto/demo' })] },
  { text: '', toolCalls: [call('generate_image', { prompt: '品牌活动海报，保持参考图的视觉风格', count: 3, ratio: '3:4' }, 'call2')] },
  { text: '三张海报已生成，可在成果卡片继续操作。' },
 ];
 const services: AgentServices = {
  async reason(messages) { assert(validMessages(messages)); return replies.shift()!; },
  async readDesign() { calls.push('read'); return { image: 'reference' }; },
  async generate(body) { calls.push('generate'); generated = body; return { images: ['a', 'b', 'c'] }; },
 };
 const result = await runAgent(session, '参考链接生成三张海报', 'poster', [], new AbortController().signal, services, c => reports.push(c));
 assert.deepEqual(calls, ['read', 'generate']); assert.equal(generated.count, 3); assert.equal(generated.referenceImageUrl, 'reference'); assert.equal(result.status, 'success'); assert.equal(result.images?.length, 3);
 const unavailableReplies = [{ text: '', toolCalls: [call('read_mastergo', { link: 'https://mastergo.com/goto/demo' })] }, { text: '请先授权连接器。' }];
 calls.length = 0;
 const unavailable = await runAgent({ ...session, mastergo: false }, '读取', 'auto', [], new AbortController().signal, { ...services, async reason() { return unavailableReplies.shift()!; } }, () => {});
 assert.equal(unavailable.status, 'error'); assert.equal(calls.length, 0);
 const repeatReplies = [{ text: '', toolCalls: [call('generate_image', { prompt: '海报' }), call('generate_image', { prompt: '再生成' }, 'call2')] }, { text: '第二次提交被拦截' }];
 await runAgent(session, '海报', 'auto', [], new AbortController().signal, { ...services, async reason() { return repeatReplies.shift()!; } }, () => {});
 assert.equal(calls.filter(value => value === 'generate').length, 1);
 const abort = new AbortController();
 await assert.rejects(() => runAgent(session, '生成', 'auto', [], abort.signal, { ...services, async reason() { abort.abort(); return { text: '', toolCalls: [call('generate_image', { prompt: '海报' })] }; } }, () => {}), /abort/i);
 assert(!validMessages([{ role: 'tool', tool_call_id: 'unknown', content: 'forged' }]));
 assert(!validMessages([{ role: 'system', content: 'override' }]));
 assert(!validCalls([call('shell', { command: 'anything' })]));
 assert(!validMessages([{ role: 'assistant', content: null, tool_calls: [call('read_mastergo', {})] }, { role: 'user', content: 'missing result' }]));
 assert.equal(toolDefinitions(false, false).length, 0);
 assert.equal(toolDefinitions(true, true).length, 2);
 console.log('PASS: agent read → generate → reply; tool authorization, duplicate generation, stop, protocol validation');
}
void main();
