'use client';

import { useEffect, useState } from 'react';
import { Link2, Plus, Search, Pencil, ChevronLeft, ChevronRight, Check, Server } from 'lucide-react';
import ConnectorDialog from './connector-dialog';
import { connectorRequest, field, primaryButton, type MasterGoConnection } from './client';
import './connectors.css';
import ConnectorLogo from './connector-logo';
import { connectorPresets, isConnectorPreset } from './configuration';

type Config = Record<string, { command?: string; url?: string; disabled?: boolean; [key: string]: unknown }>;
const catalog = [
  { name: 'MasterGo', mark: 'M', color: '#ed408d', description: '连接设计画板，将设计稿作为参考图导入画布', available: true },
  { name: 'Figma', mark: 'F', color: '#fff', description: '连接设计文件，获取界面和组件信息' },
  { name: '飞书', mark: '飞', color: '#3379f6', description: '连接文档与知识库，让创作信息触手可及' },
  { name: 'Notion', mark: 'N', color: '#464646', description: '搜索工作空间，整理灵感与创作笔记' },
  { name: 'Google Drive', mark: 'G', color: '#fff', description: '连接云端文件，读取文档与参考素材' },
  { name: 'GitHub', mark: 'G', color: '#51505b', description: '连接代码仓库，查找项目与设计资源' },
];

export default function ConnectorsTab({ loggedIn, onLogin }: { loggedIn: boolean; onLogin: () => void }) {
  const [connection, setConnection] = useState<MasterGoConnection | null>(null);
  const [servers, setServers] = useState<Config>({});
  const [panel, setPanel] = useState<'manage' | 'editor' | 'mastergo' | null>(null);
  const [query, setQuery] = useState('');
  const [mcpQuery, setMcpQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [configReady, setConfigReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setConnection(null); setServers({}); setError(''); setConfigReady(false);
    if (!loggedIn) return;
    const abort = new AbortController();
    setLoading(true);
    connectorRequest<{ connection: MasterGoConnection | null; mcpServers: Config }>('GET', undefined, abort.signal)
      .then(data => { setConnection(data.connection); setServers(data.mcpServers || {}); setConfigReady(true); })
      .catch(cause => { if (!abort.signal.aborted) setError(cause.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [loggedIn]);

  function open(next: typeof panel) { setError(''); setMessage(''); setToken(''); setPanel(next); }
  function login() { setPanel(null); onLogin(); }
  function editor(name?: string) {
    setEditingName(name ?? null);
    setServiceName(name ?? '');
    setDraft(name ? JSON.stringify(servers[name], null, 2) : '');
    open('editor');
  }
  async function run(task: () => Promise<void>) {
    setBusy(true); setError(''); setMessage('');
    try { await task(); } catch (cause) { setError(cause instanceof Error ? cause.message : '操作失败'); }
    finally { setBusy(false); }
  }
  async function updateService(body: object) {
    const result = await connectorRequest<{ mcpServers: Config }>('POST', body);
    setServers(result.mcpServers);
  }
  function saveDraft() { void run(async () => {
    const name = editingName ?? serviceName.trim();
    if (!name) throw new Error('请输入 MCP 名称。');
    let config;
    try { config = JSON.parse(draft); } catch { throw new Error('请输入有效的 JSON 配置。'); }
    await updateService({ action: 'saveService', name, config, edit: editingName !== null });
    setMcpQuery(''); setExpanded(name); setPanel('manage'); setMessage(`${name} 配置已保存。`);
  }); }
  function mastergo(action: 'connect' | 'test' | 'toggle' | 'disconnect') { void run(async () => {
    await connectorRequest(action === 'disconnect' ? 'DELETE' : 'POST', action === 'disconnect' ? undefined : { action, token: action === 'connect' ? token : undefined, enabled: !connection?.enabled });
    const data = await connectorRequest<{ connection: MasterGoConnection | null }>(); setConnection(data.connection);
    setToken(''); setPanel('manage'); setMessage(action === 'disconnect' ? '已断开 MasterGo' : action === 'toggle' ? '服务状态已更新' : 'MasterGo 连接检测成功');
  }); }
  function selectConnector(name: string) {
    if (!loggedIn) { login(); return; }
    if (name === 'MasterGo') { open(connection ? 'manage' : 'mastergo'); return; }
    if (!isConnectorPreset(name)) return;
    if (Object.prototype.hasOwnProperty.call(servers, name)) {
      open('manage'); setMcpQuery(''); setExpanded(name); return;
    }
    void run(async () => {
      const result = await connectorRequest<{ mcpServers: Config }>('POST', { action: 'installPreset', name });
      setServers(result.mcpServers);
      setMcpQuery('');
      setExpanded(name);
      setPanel('manage');
      setMessage(`${name} 配置已添加。请查看授权要求。`);
    });
  }
  const entries = Object.entries(servers);
  const count = entries.length + (connection ? 1 : 0);
  const filtered = catalog.filter(item => `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase()));

  return <section className="connector-page">
    <header className="connector-toolbar">
      <h1><Link2 size={25} />连接器</h1>
      <div className="connector-actions">
        <label className="connector-search"><Search size={18} /><input aria-label="搜索连接器" placeholder="搜索连接器" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <button className="connector-custom" onClick={() => open('manage')}><Pencil size={17} />自定义连接器</button>
      </div>
    </header>
    {error && !panel && <p role="alert" className="connector-error">{error}</p>}
    <div className="connector-grid">
      {filtered.map(item => <button key={item.name} className="connector-card" disabled={busy || loading} onClick={() => selectConnector(item.name)}>
        <span className="connector-logo" style={{ background: item.color }}><ConnectorLogo name={item.name} /></span>
        <span className="connector-card-copy"><span className="connector-card-name">{item.name}</span><span className="connector-card-description">{item.description}</span></span>
        {item.available && connection ? <span title={connection.enabled ? '已启用' : '已停用'} className={`connector-card-status ${connection.enabled ? 'on' : ''}`}><Check size={17} /></span> : Object.prototype.hasOwnProperty.call(servers, item.name) ? <span title="已配置" className="connector-card-status"><Check size={17} /></span> : <span className="connector-plus"><Plus size={19} /></span>}
        {!item.available && <span className="connector-catalog-label">{Object.prototype.hasOwnProperty.call(servers, item.name) ? '已配置' : '预设配置'}</span>}
      </button>)}
    </div>
    {!filtered.length && <div className="connector-empty"><Search size={28} /><p>没有找到相关连接器</p><button onClick={() => setQuery('')}>清除搜索</button></div>}
    <p className="connector-footnote">点加号添加预设配置。第三方服务需要账号授权。</p>
    {panel && <ConnectorDialog title="MCP 服务管理" subtitle="安装 MCP 服务，为 AI 扩展更多工具能力" onClose={() => { if (!busy) open(null); }} action={<button disabled={busy} className="connector-outline" onClick={() => editor()}><Plus size={18} />添加 MCP</button>}>
      {panel === 'manage' ? <div className="connector-management">
        <label className="connector-search management-search"><Search size={18} /><input aria-label="搜索 MCP" placeholder="搜索 MCP" value={mcpQuery} onChange={e => setMcpQuery(e.target.value)} /></label>
        <div className="connector-list-heading"><span>我的 MCP ({count})</span><span>{connection?.enabled ? '1 个已连接' : '暂无已连接服务'}</span></div>
        {loading ? <div className="connector-empty">正在加载服务…</div> : <>
          {connection && 'mastergo'.includes(mcpQuery.toLowerCase()) && <div className="connector-service">
            <div className="connector-service-row"><button className="connector-expand" aria-label="展开 MasterGo" aria-expanded={expanded === 'mastergo'} onClick={() => setExpanded(expanded === 'mastergo' ? null : 'mastergo')}><ChevronRight size={19} /></button><span className="connector-service-logo" style={{ background: '#ed408d' }}>M</span><button className="connector-service-copy" onClick={() => setExpanded(expanded === 'mastergo' ? null : 'mastergo')}><span>MasterGo <i className={connection.enabled ? 'on' : ''} /></span><small>读取画板 PNG 预览 · {connection.enabled ? '已启用' : '已停用'}</small></button><button role="switch" aria-checked={connection.enabled} aria-label="启用 MasterGo" disabled={busy} onClick={() => mastergo('toggle')} className={`connector-switch ${connection.enabled ? 'on' : ''}`}><span /></button></div>
            {expanded === 'mastergo' && <div className="connector-service-details"><p>最近检测：{new Date(connection.checkedAt).toLocaleString('zh-CN')}</p><div><button disabled={busy} onClick={() => mastergo('test')}>检测连接</button><button disabled={busy} onClick={() => open('mastergo')}>更新令牌</button><button disabled={busy} onClick={() => mastergo('disconnect')}>断开连接</button></div></div>}
          </div>}
          {entries.filter(([name]) => name.toLowerCase().includes(mcpQuery.toLowerCase())).map(([name, config], index) => <div className="connector-service" key={name}>
            <div className="connector-service-row"><button className="connector-expand" aria-label={`展开 ${name}`} aria-expanded={expanded === name} onClick={() => setExpanded(expanded === name ? null : name)}><ChevronRight size={19} /></button><span className="connector-service-logo" style={{ background: ['#09afc5', '#795ce2', '#dc557a'][index % 3] }}>{name[0].toUpperCase()}</span><button className="connector-service-copy" onClick={() => setExpanded(expanded === name ? null : name)}><span>{name}<i /></span><small>配置已保存 · {config.disabled ? '已停用' : '工作模式按需调用'}</small></button><button role="switch" aria-checked={!config.disabled} aria-label={`启用配置 ${name}`} disabled={busy} onClick={() => void run(() => updateService({ action: 'toggleService', name, disabled: !config.disabled }))} className={`connector-switch ${!config.disabled ? 'on' : ''}`}><span /></button></div>
            {expanded === name && <div className="connector-service-details"><p>{config.command ? `传输方式：stdio · 命令：${config.command}` : '传输方式：HTTP'}</p><p>{isConnectorPreset(name) ? connectorPresets[name].authorization : '启用后，工作模式会尝试加载工具并按任务调用。'}</p><button disabled={busy} onClick={() => editor(name)}>编辑配置</button></div>}
          </div>)}
          {!count && <div className="connector-empty"><Server size={35} /><h3>还没有添加 MCP 服务</h3><p>连接 MasterGo，或添加你的自定义 MCP 配置</p><div><button className="connector-outline" onClick={() => open('mastergo')}>连接 MasterGo</button><button className="connector-outline" onClick={() => editor()}><Plus size={16} />添加 MCP</button></div></div>}
          {!!count && mcpQuery && !entries.some(([name]) => name.toLowerCase().includes(mcpQuery.toLowerCase())) && !(connection && 'mastergo'.includes(mcpQuery.toLowerCase())) && <div className="connector-empty">没有找到相关 MCP 服务</div>}
        </>}
      </div> : panel === 'editor' ? <div className="connector-editor-panel">
        <div className="connector-editor-toolbar"><button disabled={busy} onClick={() => open('manage')}><ChevronLeft size={17} />返回 MCP 列表</button><div><button className="connector-outline" disabled={busy} onClick={() => open('manage')}>取消</button><button className="connector-save" disabled={busy || loading || (loggedIn && !configReady)} onClick={() => loggedIn ? saveDraft() : login()}>{busy ? '保存中…' : loggedIn ? '保存' : '登录并保存'}</button></div></div>
        <div className="connector-config-caption"><label htmlFor="connector-service-name">MCP 名称</label><input id="connector-service-name" className={field} value={serviceName} maxLength={120} readOnly={editingName !== null} onChange={e => setServiceName(e.target.value)} placeholder="输入服务名称" /></div>
        <div className="connector-config-caption">{editingName ? `${editingName} 配置` : '新建 MCP 配置'} <span>JSON · 工作模式按需连接</span></div>
        <div className="connector-code"><div aria-hidden="true" className="connector-line-numbers">{draft.split('\n').map((_, i) => <div key={i}>{i + 1}</div>)}</div><textarea spellCheck={false} aria-label="MCP JSON 配置" value={draft} onChange={e => setDraft(e.target.value)} placeholder={'{\n  "url": "https://example.com/mcp"\n}'} /></div>
        <div className="connector-config-help">输入当前服务的 JSON 对象，支持 command / args / env 或 url 配置。</div>
      </div> : <div className="connector-mastergo-form">
        <button className="connector-back" onClick={() => open('manage')}><ChevronLeft size={17} />返回 MCP 列表</button>
        <div className="connector-form-title"><span className="connector-logo" style={{ background: '#ed408d' }}>M</span><div><h3>连接 MasterGo</h3><p>读取设计画板，导入创作参考图</p></div></div>
        <form onSubmit={e => { e.preventDefault(); loggedIn ? mastergo('connect') : login(); }}><label>个人访问令牌<input autoFocus required type="password" autoComplete="off" maxLength={2048} value={token} onChange={e => setToken(e.target.value)} className={field} placeholder="输入 MasterGo 个人访问令牌" /></label><p>在 MasterGo 的个人设置 → 安全设置中生成令牌。</p><button disabled={busy || (loggedIn && !token.trim())} className={primaryButton}>{busy ? '检测中…' : loggedIn ? '检测并保存' : '登录后连接'}</button></form>
      </div>}
      {(error || message) && <div className="connector-feedback">{error && <p role="alert" className="connector-error">{error}</p>}{message && <p role="status">{message}</p>}</div>}
    </ConnectorDialog>}
  </section>;
}
