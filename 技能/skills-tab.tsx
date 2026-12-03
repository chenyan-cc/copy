'use client';

import { useState } from 'react';
import { ArrowLeft, BadgeCheck, Check, ListChecks, Plus, Search, Upload, WandSparkles } from 'lucide-react';
import { skills } from './catalog';
import type { SkillLibrary } from './library';
import ImportDialog from './import-dialog';
import './skills.css';

export default function SkillsTab({ library, onCreate }: { library: SkillLibrary; onCreate: () => void }) {
  const [installedView, setInstalledView] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const installed = skills.filter(skill => library.installed.includes(skill.id));
  const count = installed.length + library.imported.length;
  const matches = (skill: { name: string; description: string }) => `${skill.name} ${skill.description}`.toLowerCase().includes(query.trim().toLowerCase());

  function openInstalled(value: boolean) {
    setInstalledView(value); setQuery(''); setSelection(null); setAddOpen(false); setError('');
  }

  function change(action: () => void) {
    try { action(); setError(''); }
    catch { setError('保存技能失败，请检查浏览器存储空间。'); }
  }

  function card(skill: { id: string; name: string; description: string }, index: number) {
    const enabled = !library.disabled.includes(skill.id);
    return <article className="skills-card" key={skill.id}>
      <span className="skills-icon" data-tone={index % 3} aria-hidden="true">{skill.name.slice(0, 1).toUpperCase()}</span>
      <div className="skills-copy"><h3 title={skill.name}>{skill.name}</h3><p title={skill.description}>{skill.description}</p></div>
      {selection ? <input aria-label={`选择 ${skill.name}`} type="checkbox" checked={selection.includes(skill.id)} onChange={event => setSelection(event.target.checked ? [...selection, skill.id] : selection.filter(id => id !== skill.id))} />
        : installedView ? <button type="button" className="skills-switch" role="switch" aria-label={skill.name} aria-checked={enabled} onClick={() => change(() => library.setEnabled([skill.id], !enabled))}><span /></button>
        : <button className="skills-install" aria-label={library.installed.includes(skill.id) ? `${skill.name} 已安装` : `安装 ${skill.name}`} disabled={library.installed.includes(skill.id)} onClick={() => change(() => library.install(skill.id))}>{library.installed.includes(skill.id) ? <Check size={16} /> : <Plus size={17} />}</button>}
    </article>;
  }

  return <section className="skills-page">
    <header className="skills-toolbar">
      <h1>{installedView ? <button aria-label="返回技能" onClick={() => openInstalled(false)}><ArrowLeft size={22} /></button> : <WandSparkles size={24} />}{installedView ? `已安装技能（${count}）` : '技能'}</h1>
      <div className="skills-actions">
        <label className="skills-search"><Search size={17} /><input aria-label="搜索技能" placeholder={installedView ? '搜索已安装的技能' : '搜索技能'} value={query} onChange={event => setQuery(event.target.value)} /></label>
        {installedView ? <button onClick={() => setSelection(selection ? null : [])}><ListChecks size={17} />{selection ? '退出批量管理' : '批量管理'}</button> : <>
          <button onClick={() => openInstalled(true)}><BadgeCheck size={17} />已安装（{count}）</button>
          <div className="skills-add" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setAddOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') setAddOpen(false); }}>
            <button className="skills-primary" aria-expanded={addOpen} onClick={() => setAddOpen(!addOpen)}><Plus size={18} />添加技能</button>
            {addOpen && <div className="skills-add-menu">
              <button onClick={() => { setAddOpen(false); setImportOpen(true); }}><Upload size={16} />上传技能</button>
              <button onClick={() => { setAddOpen(false); onCreate(); }}><WandSparkles size={16} />创建技能</button>
            </div>}
          </div>
        </>}
      </div>
    </header>
    {importOpen && <ImportDialog onClose={() => setImportOpen(false)} onInstall={skill => {
      library.importSkill(skill);
      setImportOpen(false);
      openInstalled(true);
    }} />}
    {error && <p role="alert" className="skills-error">{error}</p>}
    {selection && <div className="skills-batch">
      <span>已选 {selection.length} 项</span>
      <button disabled={!selection.length} onClick={() => change(() => { library.setEnabled(selection, true); setSelection(null); })}>启用</button>
      <button disabled={!selection.length} onClick={() => change(() => { library.setEnabled(selection, false); setSelection(null); })}>停用</button>
    </div>}
    {installedView ? <>
      <section><h2>用户自定义（{library.imported.length}）</h2><div className="skills-grid">{library.imported.filter(matches).map(card)}</div>{!library.imported.filter(matches).length && <p className="skills-empty">{query ? '没有匹配的自定义技能' : '暂无自定义技能'}</p>}</section>
      <section><h2>来自市场（{installed.length}）</h2><div className="skills-grid">{installed.filter(matches).map(card)}</div>{!installed.filter(matches).length && <p className="skills-empty">{query ? '没有匹配的技能' : '暂无已安装技能'}</p>}</section>
    </> : <section><h2>精选技能</h2><div className="skills-grid">{skills.filter(matches).map(card)}</div>{!skills.some(matches) && <p className="skills-empty">没有匹配的技能</p>}</section>}
  </section>;
}
