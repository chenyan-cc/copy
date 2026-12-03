'use client';

import { Link2, WandSparkles } from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  activeItem?: string;
  onItemClick?: (item: string) => void;
  onLoginClick?: () => void;
  onToggleHistory?: () => void;
  historyExpanded?: boolean;
  currentUser?: any;
  onLogout?: () => void;
}

export default function Sidebar({ activeItem = '灵感', onItemClick, onLoginClick, onToggleHistory, historyExpanded = false, currentUser, onLogout }: SidebarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navItems: { key: string; icon: string; label: string; badge?: string }[] = [
    { key: '灵感', icon: 'home', label: '灵感' },
    { key: '生成', icon: 'generate', label: '生成' },
    { key: '资产', icon: 'assets', label: '资产' },
    { key: '画布', icon: 'canvas', label: '画布' },
    { key: '压缩', icon: 'compress', label: '压缩' },
    { key: '连接器', icon: 'connectors', label: '连接器' },
    { key: '技能', icon: 'skills', label: '技能' },
  ];

  const renderIcon = (icon: string, active: boolean) => {
    const color = active ? '#00c8d4' : '#8b8c8f';
    switch (icon) {
      case 'home':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 10L10 3l7 7v7a1 1 0 01-1 1h-4v-6H8v6H4a1 1 0 01-1-1v-7z" fill={color} />
          </svg>
        );
      case 'generate':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 3v4M10 13v4M3 10h4M13 10h4" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="10" cy="10" r="3" stroke={color} strokeWidth="1.5" />
          </svg>
        );
      case 'assets':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="3" y="3" width="14" height="14" rx="2" stroke={color} strokeWidth="1.5" />
            <path d="M3 8h14" stroke={color} strokeWidth="1.5" />
          </svg>
        );
      case 'canvas':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <rect x="2" y="4" width="16" height="12" rx="2" stroke={color} strokeWidth="1.5" />
            <path d="M6 4V3a1 1 0 011-1h6a1 1 0 011 1v1" stroke={color} strokeWidth="1.5" />
            <circle cx="10" cy="10" r="2" stroke={color} strokeWidth="1.2" />
          </svg>
        );
      case 'skills':
        return <WandSparkles size={20} color={color} />;
      case 'connectors':
        return <Link2 size={20} color={color} />;
      case 'compress':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M7 3H3v4M13 3h4v4M7 17H3v-4m10 4h4v-4" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M7 7l-4-4m10 4 4-4M7 13l-4 4m10-4 4 4" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center py-3 relative" style={{ width: '56px', minWidth: '56px', height: '100vh', background: '#18181B', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
      {/* Top Section */}
      <div className="flex flex-col items-center w-full">
        {/* Logo */}
        <div className="w-[40px] h-[40px] flex items-center justify-center mb-2">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M14 2L26 14L14 26L2 14L14 2z" fill="#00c8d4" />
            <path d="M14 6L22 14L14 22L6 14L14 6z" fill="#18181B" />
          </svg>
        </div>

        {/* Toggle History Panel Button */}
        <button
          onClick={onToggleHistory}
          className="w-[36px] h-[36px] flex items-center justify-center rounded-lg hover:bg-[rgba(255,255,255,0.06)] transition-colors"
          title={historyExpanded ? '收起历史面板' : '展开历史面板'}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            {historyExpanded ? (
              <path d="M11 4L6 9l5 5" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <path d="M7 4l5 5-5 5" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </svg>
        </button>

        {/* Divider */}
        <div className="w-[32px] h-[1px] bg-[rgba(255,255,255,0.06)] mt-2 mb-1" />

        {/* Nav Items */}
        <div className="flex flex-col items-center w-full">
          {navItems.map((item) => {
            const isActive = activeItem === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onItemClick?.(item.key)}
                className="w-[44px] h-[52px] flex flex-col items-center justify-center rounded-lg mb-0.5 relative transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                title={item.label}
              >
                {renderIcon(item.icon, isActive)}
                <span className={`text-[10px] mt-1 ${isActive ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>
                  {item.label}
                </span>
                {item.badge && (
                  <span className="absolute -top-0.5 -right-1 text-[6px] px-1 py-0 rounded-[3px] bg-[#00c8d4] text-[#18181B] font-medium leading-[10px]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bottom section */}
      <div className="flex flex-col items-center w-full pb-2">

        {/* Login button */}
        {currentUser ? (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-[32px] h-[32px] rounded-full bg-gradient-to-br from-[#00c8d4] to-[#0088aa] flex items-center justify-center mb-1 hover:opacity-80 transition-opacity"
            >
              <span className="text-[14px] font-bold text-white">{currentUser.username?.[0]?.toUpperCase() || 'U'}</span>
            </button>

            {showUserMenu && (
              <div className="absolute bottom-full left-0 mb-2 w-[180px] bg-[#25272c] rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50">
                <div className="px-3 py-2.5 border-b border-[rgba(255,255,255,0.06)]">
                  <p className="text-[13px] text-white font-medium truncate">{currentUser.username}</p>
                  <p className="text-[11px] text-[#8b8c8f] truncate">{currentUser.email}</p>
                  {currentUser.role === 'ADMIN' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[rgba(0,200,212,0.2)] text-[#00c8d4] mt-1 inline-block">管理员</span>
                  )}
                </div>
                {currentUser.role === 'ADMIN' && (
                  <a
                    href="/admin"
                    className="flex items-center gap-2 px-3 py-2 text-[13px] text-[#b0b1b4] hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M7 1a6 6 0 100 12A6 6 0 007 1z" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M7 4v3M7 9v1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                    管理后台
                  </a>
                )}
                <button
                  onClick={() => { setShowUserMenu(false); onLogout?.(); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-[#ff4757] hover:bg-[rgba(255,71,87,0.1)] transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M5 2H3a1 1 0 00-1 1v8a1 1 0 001 1h2M9 5l2 2-2 2M11 7H5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  退出登录
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onLoginClick}
            className="w-[32px] h-[32px] rounded-full bg-[rgba(0,200,212,0.1)] flex items-center justify-center mb-1 hover:bg-[rgba(0,200,212,0.2)] transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 3l1.5 3.06L13 6.5l-2.5 2.44L11 12.5 8 10.94 5 12.5l.5-3.56L3 6.5l3.5-.44L8 3z" fill="#00c8d4" />
            </svg>
          </button>
        )}

      </div>
    </div>
  );
}
