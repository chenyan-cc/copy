import { designLink, type Skill, type WorkSession, type WorkMessage } from './types';
export interface TaskServices {
  agent?: (session: WorkSession, prompt: string, skill: Skill, context: WorkMessage[], signal: AbortSignal, report: (change: Partial<WorkMessage>) => void) => Promise<Partial<WorkMessage>>;
  readDesign: (link: string, signal: AbortSignal) => Promise<{ image: string }>;
  chat: (messages: { role: string; content: string }[], signal: AbortSignal) => Promise<{ text: string }>;
  generate: (body: object, signal: AbortSignal) => Promise<{ images: string[] }>;
}
export async function runTask(session: WorkSession, prompt: string, skill: Skill, context: WorkMessage[], signal: AbortSignal, services: TaskServices, report: (change: Partial<WorkMessage>) => void): Promise<Partial<WorkMessage>> {
  if (['auto', 'poster', 'brand', 'commerce'].includes(skill)) {
    if (!services.agent) throw new Error('任务执行服务尚未接入');
    return services.agent(session, prompt, skill, context, signal, report);
  }
  const steps: string[] = [];
  function step(text: string) { signal.throwIfAborted(); steps.push(text); report({ steps: [...steps] }); }
  signal.throwIfAborted();
  const lastVisual = [...context].reverse().find(m => m.images?.length || m.reference);
  let reference = session.attachments?.[0] || lastVisual?.images?.[0] || lastVisual?.reference;
  if (skill === 'read-design' || skill === 'design-image') {
    const link = designLink(prompt); if (!link) throw new Error('请在任务中粘贴 MasterGo 画板分享链接。');
    step('正在读取 MasterGo 画板');
    const result = await services.readDesign(link, signal); signal.throwIfAborted();
    reference = result.image; step('MasterGo 画板读取完成'); report({ reference });
  }
  if (skill === 'chat') {
    step('正在整理任务回复');
    const result = await services.chat([...context.map(m => ({ role: m.role, content: m.text })), { role: 'user', content: prompt }], signal);
    step('任务回复完成'); return { text: result.text, status: 'success' };
  }
  if (skill === 'read-design') return { text: '已读取设计画板。你可以预览或加入画布，也可以切换「图片创作」，继续描述希望生成的内容。', reference, status: 'success' };
  if (!session.model) throw new Error('请先选择可用的图片模型。');
  step(reference ? '正在根据参考图生成图片' : '正在生成图片');
  const result = await services.generate({ prompt, model: session.model, ratio: session.ratio, count: session.count, referenceImageUrl: reference, conversationHistory: [...context.filter(m => m.role === 'user').map(m => ({ role: m.role, prompt: m.text })), { role: 'user', prompt }] }, signal);
  if (!result.images?.length) throw new Error('没有返回图片，请重试');
  step('图片生成完成'); return { text: '已完成图片创作，可继续描述修改要求。', images: result.images, reference, status: 'success' };
}
