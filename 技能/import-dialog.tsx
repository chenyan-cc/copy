'use client';

import { useEffect, useRef, useState } from 'react';
import { Archive, X } from 'lucide-react';
import type { ImportedSkill } from './library';
import { droppedSkills, readSkill } from './import-skill';

type Candidate = Omit<ImportedSkill, 'id'>;

export default function ImportDialog({ onClose, onInstall }: { onClose: () => void; onInstall: (skill: Candidate) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement | null>(null);
  const zipInput = useRef<HTMLInputElement>(null);
  const [auto, setAuto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  async function prepare(source: Promise<{ files: File[]; folder: boolean }>) {
    setBusy(true); setError(''); setCandidate(null);
    try {
      const { files, folder } = await source;
      const skill = await readSkill(files, folder);
      if (auto && !folder && /\.md$/i.test(files[0].name)) onInstall(skill);
      else setCandidate(skill);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '导入技能失败。');
    } finally { setBusy(false); }
  }

  function choose(input: HTMLInputElement, folder = false) {
    const files = Array.from(input.files || []);
    input.value = '';
    if (files.length) void prepare(Promise.resolve({ files, folder }));
  }

  return <dialog ref={dialog} className="skills-import-dialog" aria-labelledby="skills-import-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header><h2 id="skills-import-title">导入技能</h2><button aria-label="关闭导入弹窗" disabled={busy} onClick={onClose}><X size={18} /></button></header>
    <button className="skills-dropzone" data-dragging={dragging} disabled={busy} onClick={() => fileInput.current?.click()} onDragOver={event => {
      event.preventDefault(); if (!busy) setDragging(true);
    }} onDragLeave={() => setDragging(false)} onDrop={event => {
      event.preventDefault(); setDragging(false);
      if (!busy) void prepare(droppedSkills(event.dataTransfer.items, event.dataTransfer.files));
    }}><Archive size={28} aria-hidden="true" />{busy ? '正在读取技能…' : '拖拽文件夹或点击上传'}</button>
    <input ref={fileInput} type="file" accept=".md,.zip" hidden onChange={event => choose(event.currentTarget)} />
    <input ref={zipInput} type="file" accept=".zip" hidden onChange={event => choose(event.currentTarget)} />
    <input ref={element => { folderInput.current = element; element?.setAttribute('webkitdirectory', ''); }} type="file" hidden onChange={event => choose(event.currentTarget, true)} />
    <label className="skills-import-auto"><input type="checkbox" checked={auto} disabled={busy} onChange={event => setAuto(event.target.checked)} />纯 Markdown 自动安装</label>
    <h3>文件要求</h3>
    <ul><li>文件夹或 ZIP 需包含一个 SKILL.md 文件</li><li>Markdown 需包含 YAML 格式的技能名称和描述</li></ul>
    <div className="skills-import-links"><button disabled={busy} onClick={() => zipInput.current?.click()}>选择 ZIP 文件</button><button disabled={busy} onClick={() => folderInput.current?.click()}>选择文件夹</button></div>
    {error && <p className="skills-import-error" role="alert">{error}</p>}
    {candidate && <footer><div><strong>{candidate.name}</strong><p>{candidate.description}</p></div><button onClick={() => {
      try { onInstall(candidate); }
      catch { setError('保存技能失败，请检查浏览器存储空间。'); }
    }}>确认安装</button></footer>}
  </dialog>;
}
