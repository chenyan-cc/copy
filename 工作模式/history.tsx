'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, PanelLeftClose, LoaderCircle, AlertCircle, Pin, Pencil, ListChecks, Trash2, MoreHorizontal } from 'lucide-react';
import type { WorkController } from './use-work';
import type { WorkSession } from './types';

function taskTitle(task: WorkSession) {
  if (task.messages.length || task.titleEdited) return task.title;
  return `草稿 · ${task.draft.slice(0, 24) || '参考图片'}`;
}

export default function WorkHistory({ work, onCollapse }: { work: WorkController; onCollapse: () => void }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(8);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const renameDialog = useRef<HTMLDialogElement>(null);
  const renameInput = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuTask = work.sessions.find(task => task.id === menu?.id);
  const list = work.sessions.filter(task =>
    (task.messages.length || task.draft.trim() || task.attachments?.length || task.titleEdited) &&
    `${task.title} ${task.draft}`.toLowerCase().includes(query.toLowerCase())
  ).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);

  useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector('button')?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node) && !(event.target instanceof Element && event.target.closest('.work-history-more'))) setMenu(null);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(null); };
    const close = () => setMenu(null);
    window.addEventListener('pointerdown', dismiss);
    window.addEventListener('keydown', escape);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('keydown', escape);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  function openMenu(id: string, x: number, y: number) {
    setMenu({ id, x: Math.max(8, Math.min(x, window.innerWidth - 180)), y: Math.max(8, Math.min(y, window.innerHeight - 164)) });
  }

  useEffect(() => {
    if (!renameId) return;
    const dialog = renameDialog.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    renameInput.current?.select();
  }, [renameId]);

  function rename(task: WorkSession) {
    setTitleDraft(taskTitle(task));
    setRenameId(task.id);
  }

  function remove(ids: string[]) {
    if (!ids.length || !window.confirm(ids.length === 1 ? '确定删除这个任务？' : `确定删除选中的 ${ids.length} 个任务？`)) return;
    work.removeTasks(ids);
    setSelected(null);
  }

  return <aside className="work-history">
    <header><span>最近任务</span><button aria-label="收起历史面板" onClick={onCollapse}><PanelLeftClose size={17} /></button></header>
    <button className="work-new" onClick={() => work.newChat()}><Plus size={16} />新建任务</button>
    <label className="work-history-search"><Search size={15} /><input aria-label="搜索任务" placeholder="搜索对话" value={query} onChange={event => { setQuery(event.target.value); setLimit(8); }} /></label>
    <p className="work-history-label">最近</p>
    {selected && <div className="work-history-batch">
      <span>已选 {selected.length} 项</span>
      <button disabled={!selected.length} onClick={() => remove(selected)}>删除</button>
      <button onClick={() => setSelected(null)}>取消</button>
    </div>}
    <div className="work-history-list" onScroll={() => setMenu(null)}>
      {list.slice(0, limit).map(task => {
        const status = task.messages.at(-1)?.status;
        return <div className={`work-history-row ${task.id === work.activeId ? 'active' : ''}`} key={task.id} onContextMenu={event => { event.preventDefault(); if (!selected) openMenu(task.id, event.clientX, event.clientY); }}>
          {selected ? <label className="work-history-task">
            <input type="checkbox" checked={selected.includes(task.id)} onChange={event => setSelected(event.target.checked ? [...selected, task.id] : selected.filter(id => id !== task.id))} />
            <span>{taskTitle(task)}</span>
          </label> : <>
            <button className="work-history-task" onClick={() => work.setActiveId(task.id)}>
              {task.pinned && <Pin size={13} aria-label="已置顶" />}
              {status === 'running' && <LoaderCircle size={13} className="work-spin" />}
              {status === 'error' && <AlertCircle size={13} />}
              <span>{taskTitle(task)}</span>
              <time>{new Date(task.updatedAt).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })}</time>
            </button>
            <button className="work-history-more" aria-label={`${taskTitle(task)}的操作`} aria-expanded={menu?.id === task.id} onClick={event => {
              const bounds = event.currentTarget.getBoundingClientRect();
              if (menu?.id === task.id) setMenu(null);
              else openMenu(task.id, bounds.left, bounds.bottom);
            }}><MoreHorizontal size={16} /></button>
          </>}
        </div>;
      })}
      {!list.length && <p className="work-history-empty">{query ? '没有找到相关对话' : '你的任务会保存在这里'}</p>}
      {list.length > limit && <button onClick={() => setLimit(limit + 8)}>查看更多（{list.length - limit}）</button>}
    </div>
    <footer>工作历史保存在当前浏览器</footer>
    <dialog ref={renameDialog} className="work-access-dialog work-rename-dialog" aria-labelledby="work-rename-title" onClose={() => setRenameId(null)}>
      <form onSubmit={event => {
        event.preventDefault();
        const title = titleDraft.trim();
        if (!title || !renameId) return;
        work.patch(renameId, { title, titleEdited: true });
        renameDialog.current?.close();
      }}>
        <h2 id="work-rename-title">重命名任务</h2>
        <input ref={renameInput} aria-label="任务名称" value={titleDraft} maxLength={120} onChange={event => setTitleDraft(event.target.value)} />
        <footer>
          <button type="button" onClick={() => renameDialog.current?.close()}>取消</button>
          <button type="submit" disabled={!titleDraft.trim()}>保存</button>
        </footer>
      </form>
    </dialog>
    {menu && menuTask && createPortal(<div ref={menuRef} className="work-history-menu" role="group" aria-label="任务操作" style={{ left: menu.x, top: menu.y }}>
      <button onClick={() => { setMenu(null); work.patch(menuTask.id, { pinned: !menuTask.pinned }); }}><Pin size={15} />{menuTask.pinned ? '取消置顶' : '置顶'}</button>
      <button onClick={() => { setMenu(null); rename(menuTask); }}><Pencil size={15} />重命名</button>
      <button onClick={() => { setMenu(null); setSelected([menuTask.id]); }}><ListChecks size={15} />批量操作</button>
      <button className="danger" onClick={() => { setMenu(null); remove([menuTask.id]); }}><Trash2 size={15} />删除任务</button>
    </div>, document.body)}
  </aside>;
}
