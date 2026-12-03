import assert from 'node:assert/strict';
import { createSession, designLink, interruptedSessions, type WorkMessage } from './types';
import { runTask, type TaskServices } from './task-runner';
async function main() {
 const session = { ...createSession(), mastergo: true, model: 'test' };
 const calls: string[] = [];
 let generated: any;
 const services: TaskServices = {
  async readDesign() { calls.push('read'); return { image: 'reference' }; },
  async chat(messages) { calls.push('chat'); assert.equal(messages.at(-1)?.content, '继续讨论'); return { text: 'reply' }; },
  async generate(body) { calls.push('generate'); generated = body; return { images: ['result'] }; },
 };
 const reports: Partial<WorkMessage>[] = [];
 const result = await runTask(session, '参考 https://mastergo.com/goto/demo 生成海报', 'design-image', [], new AbortController().signal, services, c => reports.push(c));
 assert.deepEqual(calls, ['read', 'generate']); assert.equal(generated.referenceImageUrl, 'reference'); assert.equal(result.status, 'success'); assert.deepEqual(result.images, ['result']);
 assert(reports.some(c => c.reference === 'reference'));
 calls.length = 0;
 await assert.rejects(() => runTask({ ...session, mastergo: false }, 'https://mastergo.com/goto/demo', 'design-image', [], new AbortController().signal, services, () => {}), /选择已启用/);
 assert.equal(calls.length, 0);
 const stop = new AbortController();
 await assert.rejects(() => runTask(session, 'https://mastergo.com/goto/demo', 'design-image', [], stop.signal, { ...services, async readDesign() { stop.abort(); return { image: 'reference' }; } }, () => {}), /abort/i);
 assert.equal(calls.length, 0);
 await runTask(session, '继续修改', 'image', [{ id: '1', role: 'assistant', text: '', reference: 'old', images: ['latest'] }], new AbortController().signal, services, () => {});
 assert.equal(generated.referenceImageUrl, 'latest');
 await runTask(session, '继续讨论', 'chat', [{ id: 'u', role: 'user', text: '前一轮' }], new AbortController().signal, services, () => {});
 await assert.rejects(() => runTask(session, '图片', 'image', [], new AbortController().signal, { ...services, async generate() { throw new Error('provider failure'); } }, () => {}), /provider failure/);
 assert.equal(designLink('https://mastergo.com.evil.test/x'), undefined);
 assert.equal(designLink('参考 https://mastergo.com/goto/a，生成图片'), 'https://mastergo.com/goto/a');
 assert.equal(interruptedSessions([{ ...session, messages: [{ id: 'x', role: 'assistant', text: '', status: 'running' }] }])[0].messages[0].status, 'stopped');
 console.log('PASS: design → generation, tool opt-in, cancellation, latest reference, chat context, failure propagation, link validation, interrupted recovery');

}
void main();
