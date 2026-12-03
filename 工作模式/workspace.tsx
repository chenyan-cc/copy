'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Bot, ShieldCheck, ArrowUp, Square, WandSparkles, Link2, X, ChevronDown, Check, LoaderCircle, AlertCircle, ImagePlus, Download, Expand, RefreshCw, ShieldAlert, Folder, SquareTerminal, Globe } from 'lucide-react';
import ModeSwitch from './mode-switch';
import { skills, type Mode, type Skill } from './types';
import type { SkillLibrary } from '@/技能/library';
import type { WorkController } from './use-work';
import { connectorRequest, type MasterGoConnection } from '@/连接器/client';

export default function Workspace({ work, skillLibrary, mode, onMode, visible, loggedIn, onLogin, onConnectors }: { work: WorkController; skillLibrary: SkillLibrary; mode: Mode; onMode: (m: Mode) => void; visible: boolean; loggedIn: boolean; onLogin: () => void; onConnectors: () => void }) {
  const router = useRouter();
  const [picker, setPicker] = useState<'skills' | 'tools' | 'models' | 'permissions' | null>(null);
  const [skillIndex, setSkillIndex] = useState(0);
  const skillList = useRef<HTMLDivElement>(null);
  const [connection, setConnection] = useState<MasterGoConnection | null>(null);
  const [custom, setCustom] = useState<string[]>([]);
  const [toolError, setToolError] = useState('');
  const [models, setModels] = useState<{ key: string; name: string }[]>([]);
  const [taskModels, setTaskModels] = useState<{ key: string; name: string }[] | null>(null);
  const [taskModelError, setTaskModelError] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const accessDialog = useRef<HTMLDialogElement>(null);
  const [riskAccepted, setRiskAccepted] = useState(false);
  const previewRef = useRef<HTMLDialogElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const session = work.active;
  const running = session?.messages.some(m => m.status === 'running') || false;
  const [clock, setClock] = useState(Date.now());
  useEffect(() => { if (!running || !visible) return; const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, [running, visible]);
  useEffect(() => {
    if (!visible) return;
    const abort = new AbortController();
    fetch('/api/models?category=image', { signal: abort.signal }).then(async r => { const data = await r.json(); if (!r.ok) throw new Error(); setModels(data.data || []); }).catch(() => {});
    setToolError(''); setConnection(null); setCustom([]); setTaskModels(null); setTaskModelError(false);
    if (loggedIn) fetch('/api/work', { signal: abort.signal, headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` } }).then(async r => { if (!r.ok) throw new Error(); setTaskModels((await r.json()).models); }).catch(() => { if (!abort.signal.aborted) setTaskModelError(true); });
    if (loggedIn) connectorRequest<{ connection: MasterGoConnection | null; mcpServers: Record<string, { disabled?: boolean }> }>('GET', undefined, abort.signal).then(data => { setConnection(data.connection); setCustom(Object.entries(data.mcpServers || {}).filter(([, config]) => !config.disabled).map(([name]) => name)); }).catch(error => { if (!abort.signal.aborted) setToolError(error.message); });
    return () => abort.abort();
  }, [visible, loggedIn]);
  useEffect(() => { if (session && !session.model && models[0]) work.patch(session.id, { model: models[0].key }); }, [session?.id, session?.model, models]);
  useEffect(() => { if (visible) bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [session?.messages, visible]);
  useEffect(() => { if (preview) previewRef.current?.showModal(); }, [preview]);
  useEffect(() => { setPicker(null); setNotice(''); }, [session?.id]);
  if (!session) return <div className="work-loading">正在加载工作空间…</div>;
  const hasMessages = !!session.messages.length;
  const selectedModel = taskModels?.find(model => model.key === session.taskModel);
  const togglePicker = (name: NonNullable<typeof picker>) => setPicker(picker === name ? null : name);
  const availableSkills = skills.filter(skill => skillLibrary.installed.includes(skill.id) && !skillLibrary.disabled.includes(skill.id));
  const customSkills = skillLibrary.imported.filter(skill => !skillLibrary.disabled.includes(skill.id));
  const slashSearch = /^\/([^\s]*)$/.exec(session.draft);
  const slashOpen = picker === 'skills' && Boolean(slashSearch);
  const skillQuery = slashSearch?.[1].toLowerCase() ?? '';
  const skillResults = [...availableSkills, ...customSkills].filter(skill =>
    `${skill.name} ${skill.description} ${availableSkills.some(item => item.id === skill.id) ? skill.id : ''}`.toLowerCase().includes(skillQuery)
  );
  const highlightedIndex = Math.min(skillIndex, skillResults.length - 1);
  const effectiveSkill: Skill = availableSkills.find(skill => skill.id === session.skill)?.id || 'auto';
  const selectedSkill = customSkills.find(skill => skill.id === session.customSkillId) || availableSkills.find(skill => skill.id === effectiveSkill);
  const selectSkill = (skill: Skill, customSkillId?: string) => { work.patch(session.id, { skill, customSkillId, draft: session.draft.replace(/^\/[^\s]*/, '').trimStart() }); setPicker(null); textarea.current?.focus(); };
  function chooseSkill(id: string) {
    const builtIn = availableSkills.find(skill => skill.id === id);
    if (builtIn) selectSkill(builtIn.id);
    else selectSkill('auto', id);
  }
  function submit() {
    if (!loggedIn) { onLogin(); return; }
    if (!session || running || uploading || slashOpen || !session.draft.trim()) return;
    setPicker(null); void work.execute(session.id, session.draft, effectiveSkill);
  }
  async function upload(file?: File) {
    if (!file || !session) return;
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) { setNotice('请上传 10 MB 以内的图片。'); return; }
    if (!loggedIn) { onLogin(); return; }
    const ownerId = session.id;
    setUploading(true); setNotice('');
    try {
      const body = new FormData(); body.append('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body });
      const result = await response.json(); if (!response.ok || !result.url) throw new Error(result.error || '上传失败');
      work.patch(ownerId, { attachments: [result.url] });
    } catch (error) { setNotice(error instanceof Error ? error.message : '上传失败'); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ''; }
  }
  async function addToCanvas(image: string) {
    try {
      const id = crypto.randomUUID();
      sessionStorage.setItem(`work-canvas-import:${id}`, image);
      const projects = JSON.parse(localStorage.getItem('canvasProjects') || '[]');
      localStorage.setItem('canvasProjects', JSON.stringify([{ id, title: session?.title || '工作创作', updatedAt: Date.now(), thumbnail: image }, ...projects]));
      router.push(`/canvas/${id}?workImport=1`);
    } catch { setNotice('加入画布失败，浏览器存储空间可能不足。'); }
  }
  async function download(image: string) {
    try { const response = await fetch(image.startsWith('data:image/') ? image : `/api/image-proxy?url=${encodeURIComponent(image)}`); if (!response.ok) throw new Error(); const blob = await response.blob(); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `口袋画匠-${Date.now()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); } catch { setNotice('下载失败，请打开预览后保存图片。'); }
  }
  function imageCard(image: string, label: string) { return <div className="work-image" key={image}><button className="work-image-preview" aria-label={`预览${label}`} onClick={() => setPreview(image)}><img src={image} alt={label} /></button><div><span>{label}</span><button title="预览" onClick={() => setPreview(image)}><Expand size={14} /></button><button title="下载" onClick={() => void download(image)}><Download size={14} /></button><button title="加入画布" onClick={() => void addToCanvas(image)}><ImagePlus size={14} />加入画布</button></div></div>; }
  return <div className={`work-workspace ${hasMessages ? 'has-messages' : ''}`}>
    {hasMessages && <header className="work-conversation-header"><span>{session.title}</span><ModeSwitch mode={mode} onChange={onMode} /></header>}
    <div className="work-messages">{!hasMessages ? <div className="work-welcome"><h1>口袋画匠，今天帮你做些什么？</h1><ModeSwitch mode={mode} onChange={onMode} /></div> : <div className="work-message-list">{session.messages.map(message => <article key={message.id} className={`work-message ${message.role}`}>
      <div className="work-message-author">{message.role === 'user' ? '你' : <><WandSparkles size={16} />口袋画匠{message.status === 'running' && <span>执行中</span>}{message.startedAt && <small className="work-elapsed">{Math.max(0, Math.floor(((message.finishedAt || clock) - message.startedAt) / 1000))} 秒</small>}</>}</div>
      {message.steps?.length ? <details className="work-execution" open={message.status === 'running'}><summary>{message.status === 'running' ? '正在执行任务' : message.status === 'error' ? '执行遇到问题' : '查看执行过程'}<span>{message.steps.length} 条记录</span></summary><div className="work-steps">{message.steps.map((step, index) => <div key={index}>{message.status === 'running' && index === message.steps!.length - 1 ? <LoaderCircle size={13} className="work-spin" /> : index === message.steps!.length - 1 && message.status !== 'success' ? <AlertCircle size={13} /> : <Check size={13} />}<span>{step}</span></div>)}</div></details> : null}
      <p className={message.status === 'error' ? 'work-message-error' : ''}>{message.text}</p>
      {message.reference && <div className="work-deliverable-label">参考资料</div>}{message.reference && imageCard(message.reference, '设计参考')}
      {!!message.images?.length && <div className="work-deliverable-heading"><Check size={15} />创作成果<span>{message.images.length} 张图片</span></div>}{!!message.images?.length && <div className="work-results">{message.images.map((image, i) => imageCard(image, `创作结果 ${i + 1}`))}</div>}
      {(message.status === 'error' || message.status === 'stopped') && message.request && <button className="work-retry" disabled={running} onClick={() => void work.execute(session.id, message.request!.prompt, message.request!.skill, message.id)}><RefreshCw size={13} />重试任务</button>}
    </article>)}<div ref={bottom} /></div>}</div>
    <div className="work-compose-wrap">
      {(work.storageError || notice) && <p className="work-notice" role="alert">{work.storageError || notice}</p>}
      {!hasMessages && <div className="work-starters work-task-examples"><button onClick={() => { selectSkill('poster'); work.patch(session.id, { draft: '参考这个 MasterGo 画板，制作三张品牌活动海报：' }); }}>制作活动海报<span>参考设计，延续品牌风格</span></button><button onClick={() => { selectSkill('commerce'); work.patch(session.id, { draft: '帮我为这个商品规划一组电商营销图片，先梳理卖点与画面方向。' }); }}>规划电商套图<span>从商品卖点到成套视觉</span></button><button onClick={() => { selectSkill('auto'); work.patch(session.id, { draft: '我想做一套新的品牌视觉，先帮我梳理创作方向。' }); }}>一起梳理想法<span>讨论目标，明确创作方向</span></button></div>}
      <div className="work-composer">
        <input hidden ref={fileInput} type="file" accept="image/*" aria-label="上传工作参考图" onChange={e => void upload(e.target.files?.[0])} />
        {!!session.attachments?.length && <div className="work-attachment"><img src={session.attachments[0]} alt="工作参考附件" /><span>本次任务的参考图片</span><button aria-label="移除参考附件" onClick={() => work.patch(session.id, { attachments: [] })}><X size={14} /></button></div>}
        <div className="work-selected">{selectedSkill && <span><WandSparkles size={12} />{selectedSkill?.name}<button aria-label="取消技能" onClick={() => selectSkill('auto')}><X size={12} /></button></span>}</div>
        <textarea ref={textarea} aria-label="工作任务"
          aria-controls={slashOpen ? 'work-slash-skills' : undefined}
          aria-activedescendant={slashOpen && highlightedIndex >= 0 ? `work-slash-skill-${highlightedIndex}` : undefined}
          placeholder="今天帮你做些什么？可粘贴设计链接，输入 / 调用技能"
          value={session.draft}
          onChange={event => {
            const draft = event.target.value;
            work.patch(session.id, { draft });
            setSkillIndex(0);
            if (/^\/[^\s]*$/.test(draft)) {
              setPicker('skills');
              if (skillList.current) skillList.current.scrollTop = 0;
            } else if (picker === 'skills') setPicker(null);
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape') { setPicker(null); return; }
            if (slashOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && skillResults.length) {
              event.preventDefault();
              const direction = event.key === 'ArrowDown' ? 1 : -1;
              const next = (highlightedIndex + direction + skillResults.length) % skillResults.length;
              setSkillIndex(next);
              skillList.current?.children[next]?.scrollIntoView({ block: 'nearest' });
              return;
            }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (slashOpen) {
                const highlighted = skillResults[highlightedIndex];
                if (highlighted) chooseSkill(highlighted.id);
              } else submit();
            }
          }}
        />
        <div className="work-composer-footer"><div><button aria-label="上传参考图片" disabled={uploading} onClick={() => fileInput.current?.click()}>{uploading ? <LoaderCircle size={15} className="work-spin" /> : <Plus size={19} />}</button></div><div className="work-send-controls"><button aria-expanded={picker === 'models'} onClick={() => togglePicker('models')}><Bot size={16} />{selectedModel?.name || (session.taskModel ? '模型不可用' : 'Auto')}<ChevronDown size={12} /></button>{running ? <button className="work-send" aria-label="停止任务" onClick={() => work.stop(session.id)}><Square size={15} /></button> : <button className="work-send" aria-label="发送工作任务" disabled={slashOpen || !session.draft.trim() || uploading} onClick={submit}><ArrowUp size={20} /></button>}</div></div>
        {picker === 'tools' && <div className="work-picker"><header>已启用的连接器<button aria-label="关闭选择器" onClick={() => setPicker(null)}><X size={15} /></button></header>{connection?.enabled && <div className="work-picker-item"><span><strong>MasterGo</strong><small>自动读取画板参考图</small></span></div>}
        {custom.map(name => <div className="work-picker-item" key={name}><span><strong>{name}</strong><small>已启用 · 按任务自动调用</small></span></div>)}
        {!connection?.enabled && !custom.length && <p>暂无已启用的连接器</p>}{toolError && <p role="alert">{toolError}</p>}<button className="work-manage-tools" onClick={onConnectors}>管理连接器 →</button></div>}
        {picker === 'models' && <div className="work-picker work-model-picker">
          <button className="work-picker-item" onClick={() => { work.patch(session.id, { taskModel: '' }); setPicker(null); }}>
            <span><strong>Auto</strong><small>{taskModels?.[0]?.name || '自动选择工具调用模型'}</small></span>{!session.taskModel && <Check size={15} />}
          </button>
          {taskModels?.map(model => <button className="work-picker-item" key={model.key} onClick={() => { work.patch(session.id, { taskModel: model.key }); setPicker(null); }}><span><strong>{model.name}</strong></span>{selectedModel?.key === model.key && <Check size={15} />}</button>)}
          {!loggedIn && <button className="work-manage-tools" onClick={onLogin}>登录后查看可用模型</button>}
          {taskModels?.length === 0 && <p>未配置可用模型。可设置 OPENROUTER_API_KEY 启用免费模型，或在后台添加工具调用模型。</p>}
          {loggedIn && !taskModels && <p>{taskModelError ? '模型加载失败，请重新进入工作模式。' : '正在加载模型…'}</p>}
        </div>}
        {slashOpen && <section className="work-slash-panel" aria-label="技能菜单">
        <header><span>技能（{skillResults.length}）</span><button type="button" aria-label="关闭技能菜单" onClick={() => { setPicker(null); textarea.current?.focus(); }}><X size={15} /></button></header>
        <div id="work-slash-skills" ref={skillList} className="work-slash-list" role="listbox" aria-label="匹配的技能">
          {skillResults.map((skill, index) => <button type="button" role="option" aria-selected={index === highlightedIndex} id={`work-slash-skill-${index}`} key={skill.id} onClick={() => chooseSkill(skill.id)}>
            <WandSparkles size={16} aria-hidden="true" /><strong title={skill.name}>{skill.name}</strong><span title={skill.description}>{skill.description}</span>
            {selectedSkill?.id === skill.id && <Check size={15} aria-label="当前技能" />}
          </button>)}
        </div>
        {!skillResults.length && <p role="status">没有匹配的技能</p>}
        </section>}
      </div>
      <div className="work-input-meta" style={slashOpen ? { visibility: 'hidden' } : undefined}>
        <button aria-expanded={picker === 'tools'} onClick={() => togglePicker('tools')}><Link2 size={15} />连接器<ChevronDown size={12} /></button>
        <button aria-expanded={picker === 'permissions'} aria-controls="work-permission-panel" onClick={() => togglePicker('permissions')}><ShieldCheck size={15} />{session.mcpFullAccess ? '完全访问' : '默认权限'}<ChevronDown size={12} /></button>
        {picker === 'permissions' && <div className="work-picker work-permission-picker" id="work-permission-panel" onKeyDown={event => { if (event.key === 'Escape') setPicker(null); }}>
          <p>{session.mcpFullAccess ? '当前会话中，已选连接器的 MCP 工具可直接执行，无需逐次确认。' : '当前为默认权限，所有操作都会在安全沙箱约束内进行，超出范围会请求你的允许。'}</p>
          <label className="work-permission-toggle">
            <span>允许完全访问</span>
            <input type="checkbox" role="switch" checked={session.mcpFullAccess === true} onChange={event => {
              if (!event.target.checked) {
                work.patch(session.id, { mcpFullAccess: false });
                return;
              }
              setRiskAccepted(false);
              accessDialog.current?.showModal();
            }} />
          </label>
        </div>}
      </div>
    </div>
    <dialog ref={accessDialog} className="work-access-dialog" aria-labelledby="work-access-title" aria-describedby="work-access-description">
      <header>
        <ShieldAlert size={20} aria-hidden="true" />
        <h2 id="work-access-title">确认允许完全访问？</h2>
        <button aria-label="关闭" onClick={() => accessDialog.current?.close()}><X size={18} /></button>
      </header>
      <div className="work-access-body">
        <p id="work-access-description">开启后，当前会话中已选连接器的 MCP 操作会跳过逐次确认。实际能执行的操作取决于连接器已获得的权限。</p>
        <ul>
          <li><Folder size={16} /><div><strong>文件操作</strong><p>连接器可在授权范围内读取或修改文件与画板。</p></div></li>
          <li><SquareTerminal size={16} /><div><strong>本地服务</strong><p>任务可调用已配置并受服务端支持的本地 MCP 工具。</p></div></li>
          <li><Globe size={16} /><div><strong>访问互联网</strong><p>已启用的远程连接器可向授权服务发送任务数据。</p></div></li>
        </ul>
        <label><input type="checkbox" checked={riskAccepted} onChange={event => setRiskAccepted(event.target.checked)} />我已了解风险，并对自己的数据安全负责</label>
        <footer>
          <button autoFocus onClick={() => accessDialog.current?.close()}>取消</button>
          <button disabled={!riskAccepted} onClick={() => {
            if (!riskAccepted) return;
            work.patch(session.id, { mcpFullAccess: true });
            accessDialog.current?.close();
          }}>允许完全访问</button>
        </footer>
      </div>
    </dialog>
    {preview && <dialog ref={previewRef} className="work-preview" onCancel={() => setPreview(null)}><button autoFocus aria-label="关闭图片预览" onClick={() => setPreview(null)}><X size={20} /></button><img src={preview} alt="图片预览" /></dialog>}
  </div>;
}
