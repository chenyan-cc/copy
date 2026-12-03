'use client';

import { useState, useEffect, useRef, type ComponentType } from 'react';

// 复用灵感页的发现内容数据
const quickStartItems = [
  {
    url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20dreamy%20watercolor%20landscape%20mountains%20and%20lake%20soft%20colors&image_size=landscape_16_9',
    title: '梦幻水彩山水',
    desc: '柔和水彩风格的山川湖泊风景',
    prompt: 'Dreamy watercolor landscape with mountains and lake, soft pastel colors, artistic rendering, peaceful atmosphere',
  },
  {
    url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20cyberpunk%20city%20neon%20lights%20night%20scene&image_size=landscape_16_9',
    title: '赛博朋克城市',
    desc: '霓虹灯下的未来都市夜景',
    prompt: 'Cyberpunk city with neon lights, futuristic architecture, night scene, atmospheric rain',
  },
  {
    url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20fantasy%20forest%20with%20glowing%20mushrooms%20and%20fireflies&image_size=landscape_16_9',
    title: '奇幻发光森林',
    desc: '萤火虫与发光蘑菇的魔法森林',
    prompt: 'Fantasy forest with glowing mushrooms and fireflies, magical atmosphere, bioluminescent plants',
  },
  {
    url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20traditional%20chinese%20ink%20painting%20landscape&image_size=landscape_16_9',
    title: '传统水墨画',
    desc: '云雾缭绕的中国水墨山水',
    prompt: 'Traditional Chinese ink painting landscape, misty mountains, poetic atmosphere, monochrome tones',
  },
  {
    url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20abstract%20fluid%20art%20colorful%20swirls%20gradient&image_size=landscape_16_9',
    title: '抽象流体艺术',
    desc: '色彩斑斓的抽象流体漩涡',
    prompt: 'Abstract fluid art with colorful swirls and gradients, dynamic composition, vibrant colors',
  },
  {
    url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20ancient%20temple%20at%20sunset%20golden%20light&image_size=landscape_16_9',
    title: '日落古寺',
    desc: '金色夕阳下的古老寺庙',
    prompt: 'Ancient temple at sunset with golden light, serene atmosphere, traditional architecture',
  },
];

interface CanvasProject {
  id: string;
  title: string;
  thumbnail?: string;
  updatedAt: number;
}

const STORAGE_KEY = 'canvasProjects';

export interface CanvasTabProps {
  onNavigateToGenerate?: (data: { prompt: string; images: string[] }) => void;
  GenerationComposer?: ComponentType<{
    variant?: string;
    showTitle?: boolean;
    onNavigateToGenerate?: (data: { prompt: string; images: string[] }) => void;
    skipGeneration?: boolean;
  }>;
}

export default function CanvasTab({ onNavigateToGenerate, GenerationComposer }: CanvasTabProps) {
  const [projects, setProjects] = useState<CanvasProject[]>([]);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const persistProjects = (nextProjects: CanvasProject[]) => {
    const sortedProjects = [...nextProjects].sort((a, b) => b.updatedAt - a.updatedAt);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sortedProjects));
    setProjects(sortedProjects);
  };

  const loadProjects = () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const nextProjects = JSON.parse(stored) as CanvasProject[];
        setProjects([...nextProjects].sort((a, b) => b.updatedAt - a.updatedAt));
      } catch {}
    } else {
      setProjects([]);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  // 监听自定义保存事件 + 窗口焦点，从编辑器返回时刷新数据
  useEffect(() => {
    const handleSave = () => loadProjects();
    window.addEventListener('canvasProjectSaved', handleSave);
    window.addEventListener('focus', handleSave);
    return () => {
      window.removeEventListener('canvasProjectSaved', handleSave);
      window.removeEventListener('focus', handleSave);
    };
  }, []);

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.canvas-menu-wrapper')) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 重命名输入框自动聚焦
  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const handleNewProject = () => {
    const newId = Date.now().toString();
    // 先创建项目记录
    const newProject: CanvasProject = {
      id: newId,
      title: '未命名项目',
      updatedAt: Date.now(),
    };
    persistProjects([newProject, ...projects]);
    // 跳转到编辑器页面
    window.open(`/canvas/${newId}`, '_blank', 'noopener,noreferrer');
  };

  const handleQuickStartClick = (item: typeof quickStartItems[0]) => {
    onNavigateToGenerate?.({ prompt: item.prompt, images: [] });
  };

  const handleMenuToggle = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    setActiveMenuId(prev => prev === projectId ? null : projectId);
  };

  const handleRename = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project) {
      setRenamingId(projectId);
      setRenameValue(project.title);
    }
    setActiveMenuId(null);
  };

  const handleRenameConfirm = (projectId: string) => {
    if (renameValue.trim()) {
      persistProjects(projects.map(p =>
        p.id === projectId ? { ...p, title: renameValue.trim(), updatedAt: Date.now() } : p
      ));
    }
    setRenamingId(null);
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent, projectId: string) => {
    if (e.key === 'Enter') handleRenameConfirm(projectId);
    if (e.key === 'Escape') setRenamingId(null);
  };

  const handleDelete = (projectId: string) => {
    persistProjects(projects.filter(p => p.id !== projectId));
    setActiveMenuId(null);
  };

  const formatTime = (ts: number) => {
    const now = Date.now();
    const diff = now - ts;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
    const d = new Date(ts);
    return `${d.getMonth() + 1}月${d.getDate()}日修改`;
  };

  return (
    <div ref={scrollRef} className="canvas-page flex-1 flex flex-col overflow-y-auto h-full" style={{ background: '#0F0F12' }}>
      {/* 内容容器 - 最大宽度1600px，居中 */}
      <div className="canvas-content w-full mx-auto">
        {/* 顶部生图模块 */}
        <div className="canvas-hero flex flex-col items-center pt-8 pb-6">
          <h1 className="text-[22px] font-semibold text-white mb-6">今天想在无限画布创作什么？</h1>
          <div className="w-full max-w-[700px]">
            {GenerationComposer ? (
              <GenerationComposer
                variant="full"
                showTitle={false}
                onNavigateToGenerate={onNavigateToGenerate}
                skipGeneration={true}
              />
            ) : (
              <button
                type="button"
                className="w-full rounded-2xl border border-white/10 bg-[#1a1b1f] px-5 py-4 text-left text-sm text-[#9aa0a8]"
                onClick={() => onNavigateToGenerate?.({ prompt: '', images: [] })}
              >
                接入宿主生成组件后，可在这里显示完整生图输入框
              </button>
            )}
          </div>
        </div>

        {/* 快速开始模块 */}
        <div className="canvas-quick-start">
          <h2 className="canvas-section-title text-[16px] font-medium text-white mb-3">快速开始</h2>
          <div className="canvas-quick-grid">
            {/* 模板卡片 - 单行不换行 */}
            {quickStartItems.map((item, i) => (
              <div
                key={i}
                className="canvas-quick-card cursor-pointer relative"
                onClick={() => handleQuickStartClick(item)}
              >
                {/* 图片容器 - 全卡片大小 */}
                <div className="canvas-quick-preview relative">
                  <img
                    src={item.url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.parentElement!.style.background = 'linear-gradient(135deg, #1a2a3a, #0a1520)';
                    }}
                  />
                  {/* 底部渐变遮罩 */}
                  <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/60 to-transparent" />
                </div>
                {/* 标题 overlay - 绝对定位在底部 */}
                <div className="absolute bottom-0 left-0 right-0 px-3 py-2">
                  <p className="text-[13px] text-white font-medium truncate">{item.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 最近项目模块 */}
        <div className="canvas-recent">
          <h2 className="canvas-section-title text-[16px] font-medium text-white mb-3">最近项目</h2>
          <div className="canvas-recent-grid">
            {/* 新建空白画布卡片 - 始终在第一个位置 */}
            <div
              className="canvas-recent-card canvas-new-project-card group cursor-pointer"
              onClick={handleNewProject}
            >
              <div className="canvas-recent-thumb flex items-center justify-center bg-[#1a1b1e]">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <path d="M16 8v16M8 16h16" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
              <div className="mt-2 px-1">
                <p className="text-[13px] text-white truncate">新建空白画布</p>
              </div>
            </div>
            {/* 历史项目 */}
            {projects.map((project) => (
              <div
                key={project.id}
                className="canvas-recent-card group cursor-pointer"
                onClick={() => window.open(`/canvas/${project.id}`, '_blank', 'noopener,noreferrer')}
              >
                {/* 菜单包裹器 */}
                <div className="canvas-menu-wrapper relative">
                  {/* 右上角三点按钮 */}
                  <button
                    className={`canvas-more-btn absolute top-2 right-2 w-7 h-7 rounded-md flex items-center justify-center transition-opacity z-10 ${
                      activeMenuId === project.id
                        ? 'opacity-100 bg-black/70'
                        : 'opacity-0 group-hover:opacity-100 bg-black/50'
                    }`}
                    onClick={(e) => handleMenuToggle(e, project.id)}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="3" r="1.2" fill="#fff" />
                      <circle cx="7" cy="7" r="1.2" fill="#fff" />
                      <circle cx="7" cy="11" r="1.2" fill="#fff" />
                    </svg>
                  </button>

                  {/* 弹出菜单 */}
                  {activeMenuId === project.id && (
                    <div className="canvas-popover-menu absolute top-10 right-2 z-50">
                      <div className="canvas-popover-content">
                        <div
                          className="canvas-menu-item"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRename(project.id);
                          }}
                        >
                          <div className="canvas-menu-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                            </svg>
                          </div>
                          <span className="canvas-menu-text">重命名</span>
                        </div>
                        <div
                          className="canvas-menu-item canvas-menu-item-delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(project.id);
                          }}
                        >
                          <div className="canvas-menu-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </div>
                          <span className="canvas-menu-text">删除</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 缩略图 */}
                <div className="canvas-recent-thumb">
                  {project.thumbnail ? (
                    <img
                      src={project.thumbnail}
                      alt={project.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#1a1b1e]">
                      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                        <rect x="4" y="4" width="20" height="20" rx="3" stroke="#333" strokeWidth="1.5" />
                        <path d="M4 10h20" stroke="#333" strokeWidth="1.5" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* 信息 */}
                <div className="mt-2 px-1">
                  {renamingId === project.id ? (
                    <input
                      ref={renameInputRef}
                      className="canvas-rename-input"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onBlur={() => handleRenameConfirm(project.id)}
                      onKeyDown={(e) => handleRenameKeyDown(e, project.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <p className="text-[13px] text-white truncate">{project.title}</p>
                  )}
                  <p className="text-[11px] text-[#555] mt-0.5">画布 · {formatTime(project.updatedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 响应式样式 - 参照即梦画布实际 CSS */}
      <style jsx>{`
        /* ===== 内容容器 ===== */
        .canvas-content {
          max-width: 2028px;
          padding-left: 40px;
          padding-right: 44px;
        }

        /* 模块垂直间距 */
        .canvas-quick-start {
          margin-bottom: 48px;
        }
        .canvas-recent {
          margin-bottom: 48px;
        }

        /* ===== 快速开始 - flex 允许换行，百分比宽度 ===== */
        .canvas-quick-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          overflow: visible;
        }

        .canvas-quick-card {
          flex: 0 0 auto;
          background: #1a1b1e;
          border-radius: 12px;
          overflow: hidden;
        }

        .canvas-quick-preview {
          width: 100%;
          aspect-ratio: 2.4 / 1;
          overflow: hidden;
          background: #111;
          transition: transform 0.3s ease;
        }
        .canvas-quick-card:hover .canvas-quick-preview {
          transform: scale(1.08);
        }

        /* 快速开始卡片宽度 - 百分比 */
        @media (min-width: 1920px) {
          .canvas-quick-card { width: calc(16.6667% - 13.3333px); }
        }
        @media (max-width: 1919px) and (min-width: 1440px) {
          .canvas-quick-card { width: calc(20% - 12.8px); }
        }
        @media (max-width: 1439px) and (min-width: 1280px) {
          .canvas-quick-card { width: calc(25% - 12px); }
        }
        @media (max-width: 1279px) and (min-width: 1024px) {
          .canvas-quick-card { width: calc(33.3333% - 10.6667px); }
        }
        @media (max-width: 1023px) {
          .canvas-quick-card { width: calc(50% - 8px); }
        }

        /* ===== 最近项目 - grid + 1fr ===== */
        .canvas-recent-grid {
          display: grid;
          gap: 16px;
          justify-content: center;
          width: 100%;
          grid-template-columns: repeat(6, 1fr);
        }

        .canvas-recent-card {
          position: relative;
          background: transparent;
          border-radius: 12px;
          transition: background-color 0.2s ease, box-shadow 0.2s ease;
        }
        .canvas-recent-card:hover {
          background-color: rgba(204, 221, 255, 0.06);
          box-shadow: 0 0 0 4px rgba(204, 221, 255, 0.06);
        }

        .canvas-recent-thumb {
          width: 100%;
          aspect-ratio: 16 / 10;
          border-radius: 12px;
          overflow: hidden;
          background: #1a1b1e;
          transition: transform 0.3s ease;
        }
        .canvas-recent-card:hover .canvas-recent-thumb {
          transform: scale(1.02);
        }

        /* 新建空白画布卡片特殊样式 */
        .canvas-new-project-card .canvas-recent-thumb {
          background: rgba(204, 221, 255, 0.04);
        }
        .canvas-new-project-card:hover .canvas-recent-thumb {
          transform: none;
        }
        .canvas-new-project-card:hover {
          background-color: rgba(204, 221, 255, 0.08);
          box-shadow: 0 0 0 4px rgba(204, 221, 255, 0.08);
        }

        .canvas-more-btn {
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .canvas-more-btn:hover {
          background: rgba(255, 255, 255, 0.15) !important;
        }

        /* ===== 弹出菜单 ===== */
        .canvas-popover-menu {
          animation: canvas-menu-fade-in 0.15s ease;
        }
        @keyframes canvas-menu-fade-in {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .canvas-popover-content {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 192px;
          padding: 4px;
          background: #1e1f22;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
          border: 1px solid rgba(255, 255, 255, 0.06);
        }

        .canvas-menu-item {
          display: flex;
          align-items: center;
          padding: 9px 12px;
          border-radius: 12px;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }
        .canvas-menu-item:hover {
          background: rgba(204, 221, 255, 0.12);
        }
        .canvas-menu-item:active {
          background: rgba(204, 221, 255, 0.24);
        }

        .canvas-menu-icon {
          flex: 0 0 auto;
          width: 20px;
          height: 20px;
          margin-right: 8px;
          color: #ddeaf0;
        }

        .canvas-menu-text {
          flex: 1 1 0%;
          font-size: 14px;
          font-weight: 400;
          line-height: 22px;
          color: #ddeaf0;
          font-family: "PingFang SC", sans-serif;
        }

        /* ===== 重命名输入框 ===== */
        .canvas-rename-input {
          width: 100%;
          font-size: 13px;
          color: #fff;
          background: #2a2b2e;
          border: 1px solid rgba(0, 200, 212, 0.4);
          border-radius: 4px;
          padding: 2px 6px;
          outline: none;
          font-family: inherit;
        }
        .canvas-rename-input:focus {
          border-color: rgba(0, 200, 212, 0.6);
        }

        /* 最近项目列数断点 */
        @media (min-width: 1921px) {
          .canvas-recent-grid {
            grid-template-columns: repeat(6, 1fr);
          }
        }
        @media (max-width: 1920px) and (min-width: 1537px) {
          .canvas-recent-grid {
            grid-template-columns: repeat(5, 1fr);
          }
        }
        @media (max-width: 1536px) and (min-width: 1281px) {
          .canvas-recent-grid {
            grid-template-columns: repeat(4, 1fr);
          }
        }
        @media (max-width: 1280px) and (min-width: 1025px) {
          .canvas-recent-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }
        @media (max-width: 1024px) {
          .canvas-recent-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        /* ===== 平板断点 ===== */
        @media (max-width: 1199px) and (min-width: 768px) {
          .canvas-content {
            padding-left: 24px;
            padding-right: 24px;
          }
          .canvas-quick-start,
          .canvas-recent {
            margin-bottom: 32px;
          }
        }

        /* ===== 移动端断点 ===== */
        @media (max-width: 767px) {
          .canvas-content {
            padding-left: 16px;
            padding-right: 16px;
          }
          .canvas-quick-start,
          .canvas-recent {
            margin-bottom: 24px;
          }
          .canvas-recent-thumb {
            aspect-ratio: 16 / 9;
          }
          .canvas-quick-preview {
            height: 140px;
            aspect-ratio: unset;
          }
        }
      `}</style>
    </div>
  );
}
