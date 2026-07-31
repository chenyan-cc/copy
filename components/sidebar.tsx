'use client';

interface SidebarProps {
  activeItem?: string;
  onItemClick?: (item: string) => void;
  onLoginClick?: () => void;
  onToggleHistory?: () => void;
  historyExpanded?: boolean;
}

export default function Sidebar({ activeItem = '灵感', onItemClick, onLoginClick, onToggleHistory, historyExpanded = false }: SidebarProps) {
  const navItems = [
    { key: '灵感', icon: 'home', label: '灵感' },
    { key: '生成', icon: 'generate', label: '生成' },
    { key: '资产', icon: 'assets', label: '资产' },
    { key: '画布', icon: 'canvas', label: '画布' },
    { key: '技能', icon: 'skills', label: '技能', badge: 'Beta' },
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
            <path d="M4 4h12v12H4z" stroke={color} strokeWidth="1.5" />
            <path d="M4 8h12" stroke={color} strokeWidth="1" />
            <path d="M8 8v8" stroke={color} strokeWidth="1" />
          </svg>
        );
      case 'skills':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 3l1.76 3.57L16 7.27l-3 2.91.71 4.12L10 12.27 6.29 14.3l.71-4.12-3-2.91 4.24-.7L10 3z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M14 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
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
        {/* Member info */}
        <button className="flex flex-col items-center mb-1">
          <span className="text-[#00c8d4] text-[10px] font-medium">+100</span>
          <span className="text-[#8b8c8f] text-[10px]">1元会员</span>
        </button>

        {/* Separator */}
        <div className="w-[32px] h-[1px] bg-[rgba(255,255,255,0.06)] my-1" />

        {/* Avatar */}
        <button className="w-[32px] h-[32px] rounded-full bg-[#3a3b3e] flex items-center justify-center mb-1">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="6" r="3" stroke="#8b8c8f" strokeWidth="1.2" />
            <path d="M2 14c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>

        {/* Login button */}
        <button
          onClick={onLoginClick}
          className="w-[32px] h-[32px] rounded-full bg-[rgba(0,200,212,0.1)] flex items-center justify-center mb-1 hover:bg-[rgba(0,200,212,0.2)] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3l1.5 3.06L13 6.5l-2.5 2.44L11 12.5 8 10.94 5 12.5l.5-3.56L3 6.5l3.5-.44L8 3z" fill="#00c8d4" />
          </svg>
        </button>

        {/* More button (three dots) */}
        <button className="w-[32px] h-[32px] flex items-center justify-center rounded-lg hover:bg-[rgba(255,255,255,0.06)] transition-colors">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="3" r="1" fill="#8b8c8f" />
            <circle cx="8" cy="8" r="1" fill="#8b8c8f" />
            <circle cx="8" cy="13" r="1" fill="#8b8c8f" />
          </svg>
        </button>
      </div>
    </div>
  );
}
