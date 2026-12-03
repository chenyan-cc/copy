'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from '@/components/sidebar';
import InspirationTab from '@/components/tabs/inspiration-tab';
import GenerateTab from '@/components/tabs/generate-tab';
import CreationTab from '@/components/tabs/creation-tab';
import AssetsTab from '@/components/tabs/assets-tab';
import CanvasTab from '@/components/tabs/canvas-tab';
import ConnectorsTab from '@/连接器/connectors-tab';
import SkillsTab from '@/技能/skills-tab';
import { createSkillDraft, useSkillLibrary } from '@/技能/library';
import CompressionTab from '@/压缩tab';
import HistoryPanel from '@/components/history-panel';
import LoginModal from '@/components/login-modal';
import { useWork } from '@/工作模式/use-work';
import WorkHistory from '@/工作模式/history';
import Workspace from '@/工作模式/workspace';
import ModeSwitch from '@/工作模式/mode-switch';
import type { Mode } from '@/工作模式/types';
import '@/工作模式/workspace.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  prompt?: string;
  images?: string[];
  model?: string;
}

interface Conversation {
  id: string;
  dbId?: string;      // 数据库记录ID（已登录用户）
  title: string;
  color: string;
  timestamp: number;
  messages: Message[];
}

const colorPalette = ['#4CAF50', '#8B6914', '#2196F3', '#FF9800', '#9C27B0', '#E91E63', '#00BCD4', '#607D8B'];

export default function Home() {
  const [mode, setMode] = useState<Mode>('creation');
  const [activeTab, setActiveTab] = useState<'inspiration' | 'generate' | 'assets' | 'canvas' | 'compression' | 'connectors' | 'skills'>('inspiration');
  const [showLogin, setShowLogin] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [generateSubTab, setGenerateSubTab] = useState<'newChat' | 'creation'>('newChat');
  const [generatedData, setGeneratedData] = useState<{ prompt: string; images: string[]; messages?: Message[]; ratio?: string; count?: number; resolution?: string; referenceImageUrl?: string; modelKey?: string } | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const skillLibrary = useSkillLibrary(currentUser?.id || 'guest');
  const work = useWork(currentUser?.id || 'guest', skillLibrary.imported.filter(skill => !skillLibrary.disabled.includes(skill.id)));
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // 用于在异步回调中访问最新的 conversations 状态
  const conversationsRef = useRef<Conversation[]>([]);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  // 用于异步回调中访问最新的 currentUser（避免闭包过时导致判断出错）
  const currentUserRef = useRef<any>(null);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // 用于异步回调中访问最新的 currentConversationId
  const currentConversationIdRef = useRef<string | null>(null);
  useEffect(() => {
    currentConversationIdRef.current = currentConversationId;
  }, [currentConversationId]);

  // 防止重复创建DB记录
  const pendingDbCreates = useRef<Set<string>>(new Set());

  // 初始化：已登录用户优先从DB加载，否则从localStorage加载
  useEffect(() => {
    const initLoad = async () => {
      const userStr = localStorage.getItem('user');
      const token = localStorage.getItem('token');

      if (userStr && token) {
        try {
          const user = JSON.parse(userStr);
          setCurrentUser(user);
          // 尝试从DB加载历史对话
          try {
            const res = await fetch('/api/generations', {
              headers: { 'Authorization': `Bearer ${token}` },
            });
            if (res.ok) {
              const { data } = await res.json();
              if (Array.isArray(data) && data.length > 0) {
                setConversations(data);
                setCurrentConversationId(data[0].id);
                setHistoryExpanded(true);
                setIsHydrated(true);
                return;
              }
            }
          } catch {}
        } catch {}
      } else if (userStr) {
        try { setCurrentUser(JSON.parse(userStr)); } catch {}
      }

      // 回退到localStorage
      const convStr = localStorage.getItem('conversations');
      if (convStr) {
        try {
          const convs = JSON.parse(convStr);
          setConversations(convs);
          if (convs.length > 0) {
            setCurrentConversationId(convs[0].id);
            setHistoryExpanded(true);
          }
        } catch {}
      }
      setIsHydrated(true);
    };
    initLoad();
  }, []);

  useEffect(() => {
    if (isHydrated) {
      localStorage.setItem('conversations', JSON.stringify(conversations));
    }
  }, [conversations, isHydrated]);

  const handleSidebarClick = (item: string) => {
    switch (item) {
      case '灵感':
        setActiveTab('inspiration');
        setHistoryExpanded(false);
        break;
      case '生成':
        setActiveTab('generate');
        setHistoryExpanded(true);
        setGenerateSubTab('newChat');
        break;
      case '资产':
        setActiveTab('assets');
        setHistoryExpanded(false);
        break;
      case '画布':
        setActiveTab('canvas');
        setHistoryExpanded(false);
        break;
      case '连接器':
        setActiveTab('connectors');
        setHistoryExpanded(false);
        break;
      case '技能':
        setActiveTab('skills');
        setHistoryExpanded(false);
        break;
      case '压缩':
        setActiveTab('compression');
        setHistoryExpanded(false);
        break;
    }
  };

  const handleToggleHistory = () => {
    setHistoryExpanded(!historyExpanded);
  };

  const handleNavigateToAssets = () => {
    setActiveTab('assets');
  };

  const handleNavigateToGenerate = async (data: { prompt: string; images: string[]; ratio?: string; count?: number; resolution?: string; referenceImageUrl?: string; modelKey?: string }) => {
    setMode('creation');
    const id = Date.now().toString();
    const color = colorPalette[conversationsRef.current.length % colorPalette.length];

    if (data.images.length > 0) {
      // 已有图片：直接展示
      const messages: Message[] = [
        { id: '1', role: 'user', prompt: data.prompt },
        { id: '2', role: 'assistant', images: data.images },
      ];
      const newConv: Conversation = { id, title: data.prompt, color, timestamp: Date.now(), messages };
      setGeneratedData({ prompt: data.prompt, images: data.images, messages, ratio: data.ratio, count: data.count, resolution: data.resolution, referenceImageUrl: data.referenceImageUrl, modelKey: data.modelKey });
      setActiveTab('generate');
      setHistoryExpanded(true);
      setGenerateSubTab('newChat');
      setConversations(prev => [newConv, ...prev]);
      setCurrentConversationId(id);

      // 已登录且有图片时，存入数据库
      const token = localStorage.getItem('token');
      if (currentUser && token) {
        try {
          const res = await fetch('/api/generations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
              prompt: data.prompt,
              result: data.images,
              parameters: { title: data.prompt, color, messages },
            }),
          });
          if (res.ok) {
            const { data: respData } = await res.json();
            setConversations(prev => prev.map(c => c.id === id ? { ...c, dbId: respData.id } : c));
          }
        } catch {}
      }
    } else {
      // 无图片：设置空 messages，让 GenerateTab useEffect 的情况3 来触发 API
      const newConv: Conversation = { id, title: data.prompt, color, timestamp: Date.now(), messages: [] };
      setGeneratedData({ prompt: data.prompt, images: [], messages: [], ratio: data.ratio, count: data.count, resolution: data.resolution, referenceImageUrl: data.referenceImageUrl, modelKey: data.modelKey });
      setActiveTab('generate');
      setHistoryExpanded(true);
      setGenerateSubTab('newChat');
      setConversations(prev => [newConv, ...prev]);
      setCurrentConversationId(id);
    }
  };

  const handleLogin = async (user: any) => {
    setCurrentUser(user);
    // 登录后从DB加载历史对话
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const res = await fetch('/api/generations', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.ok) {
          const { data } = await res.json();
          if (Array.isArray(data)) {
            setConversations(data);
            if (data.length > 0) {
              setCurrentConversationId(data[0].id);
              setHistoryExpanded(true);
              setActiveTab('generate');
            }
          }
        }
      } catch (e) {
        console.error('Failed to load conversations after login:', e);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('conversations');
    setCurrentUser(null);
    setConversations([]);
    setCurrentConversationId(null);
    setGeneratedData(null);
    setHistoryExpanded(false);
    setActiveTab('inspiration');
  };

  const handleNewChat = () => {
    setGenerateSubTab('newChat');
    setCurrentConversationId(null);
    setGeneratedData(null);
  };

  const handleSelectConversation = (id: string) => {
    const conv = conversations.find(c => c.id === id);
    if (conv) {
      const assistantMsg = conv.messages.find((m: Message) => m.role === 'assistant');
      const data = {
        prompt: conv.messages[0]?.prompt || '',
        images: assistantMsg?.images || [],
        messages: conv.messages,
      };
      setCurrentConversationId(id);
      setGenerateSubTab('newChat');
      setGeneratedData(data);
      setActiveTab('generate'); // 切换到生成 tab
    }
  };

  const handleConversationCreated = (id: string, messages: Message[]) => {
    const color = colorPalette[conversationsRef.current.length % colorPalette.length];
    const newConv: Conversation = { id, title: messages[0]?.prompt || '新对话', color, timestamp: Date.now(), messages };
    setConversations(prev => [newConv, ...prev]);
    setCurrentConversationId(id);
    // 清除旧的 generatedData，防止 useEffect 用旧数据覆盖正在生成中的消息
    setGeneratedData(null);

    // 已登录用户：立即为该对话创建 DB 占位记录（状态为 PROCESSING）
    const token = localStorage.getItem('token');
    if (currentUserRef.current && token && !pendingDbCreates.current.has(id)) {
      pendingDbCreates.current.add(id);
      fetch('/api/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          prompt: messages[0]?.prompt || '新对话',
          result: [],
          parameters: { title: messages[0]?.prompt || '新对话', color, messages },
        }),
      }).then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data?.data?.id) {
            setConversations(prev => prev.map(c => c.id === id ? { ...c, dbId: data.data.id } : c));
          }
        })
        .catch(err => console.error('DB create (conversation created):', err))
        .finally(() => pendingDbCreates.current.delete(id));
    }
  };

  const handleConversationUpdated = async (id: string, messages: Message[], title?: string) => {
    // 更新本地状态
    setConversations(prev => prev.map(c => {
      if (c.id === id) {
        return { ...c, messages, title: title || c.title, timestamp: Date.now() };
      }
      return c;
    }));

    // 同步更新 generatedData，防止 Tab 切换后重新触发生成
    if (id === currentConversationIdRef.current) {
      const allImgs = messages.filter(m => m.role === 'assistant').flatMap(m => m.images || []);
      setGeneratedData(prev => prev ? { ...prev, messages, images: allImgs } : null);
    }

    // 同步到数据库（仅已登录用户）：用 ref 读取最新 user，避免异步闭包过时
    const token = localStorage.getItem('token');
    if (!currentUserRef.current || !token) return;

    const conv = conversationsRef.current.find(c => c.id === id);
    if (!conv) return;

    const allImages = messages.filter(m => m.role === 'assistant').flatMap(m => m.images || []);
    const parameters = { title: title || conv.title, color: conv.color, messages };

    if (conv.dbId) {
      // 已有DB记录，执行更新
      try {
        const res = await fetch('/api/generations', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            id: conv.dbId,
            prompt: title || conv.title,
            result: allImages,
            status: allImages.length > 0 ? 'COMPLETED' : 'PROCESSING',
            parameters,
          }),
        });
        if (!res.ok) console.error('DB PATCH failed:', res.status, await res.text().catch(() => ''));
      } catch (err) { console.error('DB PATCH error:', err); }
    } else if (!pendingDbCreates.current.has(id)) {
      // 还未保存到DB，创建新记录
      pendingDbCreates.current.add(id);
      try {
        const res = await fetch('/api/generations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            prompt: title || conv.title,
            result: allImages,
            parameters,
          }),
        });
        if (res.ok) {
          const { data } = await res.json();
          setConversations(prev => prev.map(c => c.id === id ? { ...c, dbId: data.id } : c));
        } else {
          console.error('DB POST failed:', res.status, await res.text().catch(() => ''));
        }
      } catch (err) {
        console.error('DB POST error:', err);
      } finally {
        pendingDbCreates.current.delete(id);
      }
    }
  };

  const handleDeleteConversation = async (id: string) => {
    const conv = conversationsRef.current.find(c => c.id === id);

    setConversations(prev => prev.filter(c => c.id !== id));
    if (currentConversationId === id) {
      setCurrentConversationId(null);
      setGeneratedData(null);
      setGenerateSubTab('newChat');
    }

    // 从数据库删除
    const token = localStorage.getItem('token');
    if (currentUser && token && conv?.dbId) {
      try {
        await fetch(`/api/generations?id=${conv.dbId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` },
        });
      } catch {}
    }
  };

  return (
    <div className="app-root">
      <div className="dreamina-container">
        {/* Sidebar - narrow icon bar */}
        <Sidebar
          activeItem={
            activeTab === 'inspiration' ? '灵感' :
            activeTab === 'generate' ? '生成' :
            activeTab === 'canvas' ? '画布' :
            activeTab === 'compression' ? '压缩' :
            activeTab === 'connectors' ? '连接器' :
            activeTab === 'skills' ? '技能' : '资产'
          }
          onItemClick={handleSidebarClick}
          onLoginClick={() => currentUser ? undefined : setShowLogin(true)}
          onToggleHistory={handleToggleHistory}
          historyExpanded={historyExpanded}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        {/* Main Content Area */}
        <div className="flex flex-1 h-full overflow-hidden">
          {/* History Panel - only for generate tab */}
          {activeTab === 'generate' && historyExpanded && (mode === 'work' ? <WorkHistory work={work} onCollapse={() => setHistoryExpanded(false)} /> :
            <HistoryPanel
              onCollapse={() => setHistoryExpanded(false)}
              onNewChat={handleNewChat}
              onCreationClick={() => setGenerateSubTab('creation')}
              activeSubTab={generateSubTab}
              conversations={conversations}
              onSelectConversation={handleSelectConversation}
              onDeleteConversation={handleDeleteConversation}
              currentConversationId={currentConversationId || undefined}
            />
          )}

          {/* Tab Content */}
          <div className="flex-1 min-w-0 h-full overflow-hidden">
            {activeTab === 'inspiration' && (
              <>
                <InspirationTab onNavigateToGenerate={handleNavigateToGenerate} />
              </>
            )}
            <div style={{ display: activeTab === 'generate' && mode === 'work' ? 'block' : 'none', height: '100%' }}><Workspace key={currentUser?.id || 'guest'} work={work} skillLibrary={skillLibrary} mode={mode} onMode={setMode} visible={activeTab === 'generate' && mode === 'work'} loggedIn={Boolean(currentUser)} onLogin={() => setShowLogin(true)} onConnectors={() => { setActiveTab('connectors'); setHistoryExpanded(false); }} /></div>
            {activeTab === 'generate' && <div className="creation-mode-page" style={{ display: mode === 'creation' ? 'block' : 'none', height: '100%' }}>{(
              generateSubTab === 'newChat' ? (
                <GenerateTab
                  modeSwitch={<ModeSwitch mode={mode} onChange={setMode} />}
                  onNavigateToAssets={handleNavigateToAssets}
                  initialData={generatedData}
                  currentConversationId={currentConversationId}
                  onConversationCreated={handleConversationCreated}
                  onConversationUpdated={handleConversationUpdated}
                />
              ) : (
                <div className="h-full relative"><div className="absolute top-3 left-4 z-20"><ModeSwitch mode={mode} onChange={setMode} /></div><CreationTab onNavigateToAssets={handleNavigateToAssets} /></div>
              )
            )}</div>}
            {activeTab === 'assets' && <AssetsTab />}
            {activeTab === 'canvas' && <CanvasTab onNavigateToGenerate={handleNavigateToGenerate} />}
            {activeTab === 'compression' && <CompressionTab />}
            {activeTab === 'skills' && isHydrated && <SkillsTab key={currentUser?.id || 'guest'} library={skillLibrary} onCreate={() => {
              work.newChat(createSkillDraft);
              setMode('work');
              setGenerateSubTab('newChat');
              setHistoryExpanded(true);
              setActiveTab('generate');
            }} />}
            {activeTab === 'connectors' && isHydrated && (
              <ConnectorsTab key={currentUser?.id || 'guest'} loggedIn={Boolean(currentUser)} onLogin={() => setShowLogin(true)} />
            )}
          </div>
        </div>
      </div>

      {/* Login Modal */}
      {!currentUser && showLogin && <LoginModal onClose={() => setShowLogin(false)} onLogin={handleLogin} />}
    </div>
  );
}
