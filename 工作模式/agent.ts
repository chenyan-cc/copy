import { designLink, skills, type Skill, type WorkMessage, type WorkSession } from './types';
export interface ToolCall { id: string; type: 'function'; function: { name: string; arguments: string } }
export interface AgentMessage { role: 'user' | 'assistant' | 'tool'; content: string | null; tool_calls?: ToolCall[]; tool_call_id?: string }
export interface McpToolInfo { service: string; name: string; readOnly: boolean }
export interface AgentReply { text: string; toolCalls?: ToolCall[]; mcpTools?: Record<string, McpToolInfo> }
export interface AgentServices {
  callMcp?(tool: string, info: McpToolInfo, args: Record<string, unknown>, signal: AbortSignal): Promise<object>;
  reason(messages: AgentMessage[], signal: AbortSignal): Promise<AgentReply>;
  readDesign(link: string, signal: AbortSignal): Promise<{ image: string }>;
  generate(body: object, signal: AbortSignal): Promise<{ images: string[] }>;
}
export async function runAgent(session: WorkSession, prompt: string, skill: Skill, context: WorkMessage[], signal: AbortSignal, services: AgentServices, report: (change: Partial<WorkMessage>) => void): Promise<Partial<WorkMessage>> {
  const lastVisual = [...context].reverse().find(m => m.images?.length || m.reference);
  let reference = session.attachments?.[0] || lastVisual?.images?.[0] || lastVisual?.reference;
  let images: string[] = [];
  let generationAttempted = false;
  let readCount = 0;
  let failed = false;
  const steps: string[] = [];
  const thoughts: string[] = [];
  function step(value: string) { signal.throwIfAborted(); steps.push(value); report({ steps: [...steps] }); }
  const messages: AgentMessage[] = [...context.slice(-16).filter(m => m.text).map(m => ({ role: m.role, content: m.text })), { role: 'user', content: prompt }];
  for (let round = 0; round < 6; round++) {
    step(round ? '正在整理工具结果' : '正在理解任务');
    const reply = await services.reason(messages, signal); signal.throwIfAborted();
    if (reply.text) { thoughts.push(reply.text); report({ text: thoughts.join('\n\n') }); }
    const calls = reply.toolCalls || [];
    if (!calls.length) {
      if (!reply.text?.trim()) throw new Error('助手未返回任务回复，请检查文本模型配置。');
      step(failed ? '任务已结束，部分工具执行失败' : images.length ? '创作成果已就绪' : '本轮回复已完成');
      return { text: thoughts.join('\n\n'), images, reference, status: failed ? 'error' : 'success' };
    }
    if (calls.length > 4) throw new Error('本轮工具调用过多，已停止执行。');
    messages.push({ role: 'assistant', content: reply.text || null, tool_calls: calls });
    for (const call of calls) {
      signal.throwIfAborted();
      let result: object;
      try {
        const args = JSON.parse(call.function.arguments);
        if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('工具参数格式无效');
        if (call.function.name === 'read_mastergo') {
          if (++readCount > 2) throw new Error('读取次数已达本轮上限');
          const link = typeof args.link === 'string' ? designLink(args.link) : undefined;
          if (!link || link !== args.link) throw new Error('请提供有效的 MasterGo 画板分享链接');
          step('正在读取 MasterGo 画板');
          const data = await services.readDesign(link, signal); signal.throwIfAborted();
          reference = data.image; report({ reference }); step('MasterGo 画板已读取');
          result = { ok: true, referenceAvailable: true, note: '画板已作为视觉参考提供给图片生成工具。你只收到状态信息，不能声称已经看到了具体画面细节。' };
        } else if (call.function.name === 'generate_image') {
          if (!session.model) throw new Error('尚未配置可用图片模型');
          if (generationAttempted) throw new Error('每轮任务最多提交一次图片生成，请用户确认结果后继续修改。');
          const count = args.count === undefined ? session.count : args.count;
          const ratio = args.ratio === undefined ? session.ratio : args.ratio;
          if (typeof args.prompt !== 'string' || !args.prompt.trim() || args.prompt.length > 12000) throw new Error('图片提示词无效');
          if (!Number.isInteger(count) || count < 1 || count > 4 || !['1:1', '16:9', '9:16', '3:4', '4:3'].includes(ratio)) throw new Error('图片数量或比例无效');
          if (args.use_reference !== undefined && typeof args.use_reference !== 'boolean') throw new Error('参考图选项格式无效');
          generationAttempted = true;
          step(reference ? '正在参考画板生成图片' : '正在生成图片');
          const data = await services.generate({ prompt: args.prompt, model: session.model, count, ratio, referenceImageUrl: args.use_reference === false ? undefined : reference }, signal);
          signal.throwIfAborted();
          if (!Array.isArray(data.images) || !data.images.length || data.images.some(i => typeof i !== 'string')) throw new Error('图片服务未返回有效成果');
          images = data.images; report({ images, reference }); step(`已生成 ${images.length} 张图片`);
          result = { ok: true, count: images.length, note: '图片成果已在用户界面展示，可预览、下载或加入画布。' };
        } else {
          const tool = reply.mcpTools?.[call.function.name];
          if (!tool || !services.callMcp) throw new Error('此 MCP 工具未授权');
          step(`正在调用 ${tool.service} · ${tool.name}`);
          result = await services.callMcp(call.function.name, tool, args, signal);
          step(`${tool.service} · ${tool.name} 已完成`);
        }
      } catch (cause) {
        signal.throwIfAborted(); failed = true;
        const error = cause instanceof Error ? cause.message : '工具执行失败'; step(`执行未完成：${error}`);
        result = { ok: false, error, instruction: '如实告知用户失败原因，不要声称执行成功。' };
      }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }
  throw new Error('已达到本轮任务执行上限，已保留已有结果。请缩小任务范围后继续。');
}

export function taskInstruction(skill: Skill) { return skills.find(item => item.id === skill)?.instruction || '理解用户任务，必要时追问，直接使用可用工具完成已明确的创作需求。'; }
