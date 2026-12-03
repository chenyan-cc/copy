'use client';
import { useEffect, useRef, useState } from 'react';
import { runAgent } from './agent';
import { runTask } from './task-runner';
import { connectorRequest } from '@/连接器/client';
import { createSession, interruptedSessions, type Skill, type WorkSession, type WorkMessage } from './types';

import type { ImportedSkill } from '@/技能/library';

export function useWork(account: string, importedSkills: ImportedSkill[]) {
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [activeId, setActiveId] = useState('');
  const [storageError, setStorageError] = useState('');
  const [loadedAccount, setLoadedAccount] = useState('');
  const ref = useRef(sessions); ref.current = sessions;
  const requests = useRef(new Map<string, AbortController>());
  const scope = useRef(account); scope.current = account;
  const key = `pocket-work-v1:${account}`;
  useEffect(() => {
    requests.current.forEach(controller => controller.abort()); requests.current.clear();
    setStorageError('');
    let saved: { sessions: WorkSession[]; activeId: string } | null = null;
    try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch { setStorageError('工作历史读取失败，原数据未修改。'); }
    const next = saved && Array.isArray(saved.sessions) ? interruptedSessions(saved.sessions.filter(s => s && typeof s.id === 'string' && typeof s.draft === 'string' && Array.isArray(s.messages))).map(s => ({ ...s, skill: ['auto', 'poster', 'brand', 'commerce'].includes(s.skill) ? s.skill : 'auto' as Skill })) : [createSession()];
    if (!next.length) next.push(createSession());
    setSessions(next); setActiveId(next.some(s => s.id === saved?.activeId) ? saved!.activeId : next[0].id); setLoadedAccount(account);
    return () => { requests.current.forEach(controller => controller.abort()); requests.current.clear(); };
  }, [key, account]);
  useEffect(() => {
    if (loadedAccount !== account || !sessions.length || storageError) return;
    try { localStorage.setItem(key, JSON.stringify({ sessions, activeId })); } catch { setStorageError('浏览器存储空间不足，当前工作历史未保存。'); }
  }, [sessions, activeId, key, account, loadedAccount, storageError]);
  function patch(id: string, update: Partial<WorkSession> | ((s: WorkSession) => WorkSession)) {
    setSessions(all => all.map(s => s.id !== id ? s : typeof update === 'function' ? update(s) : { ...s, ...update, updatedAt: Date.now() }));
  }
  function newChat(draft = '') { const session = { ...createSession(), draft }; setSessions(all => [session, ...all]); setActiveId(session.id); }
  function removeTasks(ids: string[]) {
    const removed = new Set(ids);
    ids.forEach(id => requests.current.get(id)?.abort());
    const fallback = createSession();
    setSessions(all => {
      const remaining = all.filter(session => !removed.has(session.id));
      return remaining.length ? remaining : [fallback];
    });
    if (removed.has(activeId)) {
      setActiveId(ref.current.find(session => !removed.has(session.id))?.id ?? fallback.id);
    }
  }
  function stop(id: string) { requests.current.get(id)?.abort(); }
  async function execute(id: string, prompt: string, skill: Skill, retryId?: string) {
    const session = ref.current.find(s => s.id === id);
    if (!session || requests.current.has(id) || !prompt.trim()) return;
    const owner = scope.current;
    const controller = new AbortController(); requests.current.set(id, controller);
    const messageId = crypto.randomUUID();
    const context = retryId ? session.messages.slice(0, session.messages.findIndex(m => m.id === retryId) - 1) : session.messages;
    const assistant: WorkMessage = { id: messageId, role: 'assistant', text: '', status: 'running', startedAt: Date.now(), steps: [], request: { prompt, skill } };
    patch(id, s => ({ ...s, draft: '', title: s.messages.length || s.titleEdited ? s.title : prompt.slice(0, 36), updatedAt: Date.now(), messages: [...(retryId ? s.messages.filter(m => m.id !== retryId) : [...s.messages, { id: crypto.randomUUID(), role: 'user' as const, text: prompt }]), assistant] }));
    const update = (changes: Partial<WorkMessage>) => { if (owner === scope.current) patch(id, s => ({ ...s, updatedAt: Date.now(), messages: s.messages.map(m => m.id === messageId ? { ...m, ...changes, ...(changes.status && changes.status !== 'running' ? { finishedAt: Date.now() } : {}) } : m) })); };
    try {
      async function post<T>(url: string, body: object, signal: AbortSignal): Promise<T> {
        const response = await fetch(url, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token') || ''}` }, body: JSON.stringify(body) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || '任务执行失败');
        return result;
      }
      const imported = skill === 'auto' && session.customSkillId ? importedSkills.find(item => item.id === session.customSkillId) : undefined;
      const taskPrompt = imported ? `请按我选用的技能「${imported.name}」处理任务，在当前工具与权限范围内执行。\n\n技能内容：\n${imported.instruction}\n\n任务：\n${prompt}` : prompt;
      const result = await runTask(session, taskPrompt, skill, context, controller.signal, {
        agent: (task, text, recipe, history, signal, report) => runAgent(task, text, recipe, history, signal, {
          reason: (messages, signal) => post('/api/work', { messages, taskModel: task.taskModel, agent: true, skill: recipe, imageModel: task.model, referenceAvailable: Boolean(task.attachments?.length || history.some(m => m.reference || m.images?.length)) }, signal),
          callMcp: (tool, info, args, signal) => {
            if (!info.readOnly && !task.mcpFullAccess && !window.confirm(`允许 ${info.service} 执行 ${info.name}？此操作可能修改外部数据。\n\n${JSON.stringify(args, null, 2)}`)) throw new Error('用户取消了工具调用');
            return post('/api/work', { action: 'callMcp', service: info.service, tool, args, approved: !info.readOnly }, signal);
          },
          readDesign: (link, signal) => connectorRequest('POST', { action: 'preview', link }, signal),
          generate: (body, signal) => post('/api/generate', body, signal),
        }, report),
        readDesign: (link, signal) => connectorRequest('POST', { action: 'preview', link }, signal),
        chat: (messages, signal) => post('/api/work', { messages, taskModel: session.taskModel }, signal),
        generate: (body, signal) => post('/api/generate', body, signal),
      }, update);
      update(result);
    } catch (cause) {
      update({ text: controller.signal.aborted ? '已停止等待任务结果。已提交的远程生成可能仍会继续，请检查后再重试。' : cause instanceof Error ? cause.message : '执行失败，请重试', status: controller.signal.aborted ? 'stopped' : 'error' });
    } finally { if (requests.current.get(id) === controller) requests.current.delete(id); }
  }
  return { sessions, activeId, setActiveId, active: sessions.find(s => s.id === activeId), newChat, removeTasks, patch, execute, stop, storageError };
}
export type WorkController = ReturnType<typeof useWork>;
