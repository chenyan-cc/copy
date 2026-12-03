export type Mode = 'creation' | 'work';
export type Skill = 'auto' | 'poster' | 'brand' | 'commerce' | 'chat' | 'read-design' | 'design-image' | 'image';
export type Status = 'running' | 'success' | 'error' | 'stopped';
export interface WorkMessage { id: string; role: 'user' | 'assistant'; text: string; images?: string[]; reference?: string; status?: Status; startedAt?: number; finishedAt?: number; steps?: string[]; request?: { prompt: string; skill: Skill }; }
export interface WorkSession { id: string; title: string; titleEdited?: boolean; pinned?: boolean; updatedAt: number; draft: string; customSkillId?: string; attachments?: string[]; skill: Skill; mastergo: boolean; mcpServers?: string[]; mcpFullAccess?: boolean; taskModel?: string; model: string; ratio: string; count: number; messages: WorkMessage[]; }
export { skills } from '@/技能/catalog';
export function createSession(): WorkSession { return { id: crypto.randomUUID(), title: '新任务', updatedAt: Date.now(), draft: '', skill: 'auto', mastergo: false, model: '', ratio: '1:1', count: 1, messages: [] }; }
export function interruptedSessions(sessions: WorkSession[]) { return sessions.map(session => ({ ...session, messages: session.messages.map(message => message.status === 'running' ? { ...message, status: 'stopped' as const, finishedAt: Date.now(), text: '页面已关闭，任务结果未确认。请检查后重试。' } : message) })); }
export function designLink(text: string) { return text.match(/https?:\/\/[^\s<>"，。]+/g)?.find(url => { try { return new URL(url).hostname === 'mastergo.com'; } catch { return false; } }); }
