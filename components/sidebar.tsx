'use client';

interface SidebarProps {
  activeItem?: string;
  onItemClick?: (item: string) => void;
  onLoginClick?: () => void;
}

export default function Sidebar({ activeItem = '灵感', onItemClick, onLoginClick }: SidebarProps) {
  const navItems = [
    { key: '灵感', icon: 'home', label: '灵感' },
    { key: '生成', icon: 'generate', label: '生成' },
    { key: '资产', icon: 'assets', label: '资产' },
    { key: '画布', icon: 'canvas', label: '画布' },
    { key: 'Octo', icon: 'octo', label: 'Octo', badge: 'Beta' },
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
      case 'octo':
        return (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="7" stroke={color} strokeWidth="1.5" />
            <path d="M7 10l2 2 4-4" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <div className="side-menu">
      {/* Logo */}
      <div className="w-[40px] h-[40px] flex items-center justify-center mb-[40px]">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path d="M14 2L26 14L14 26L2 14L14 2z" fill="#00c8d4" />
          <path d="M14 6L22 14L14 22L6 14L14 6z" fill="#1a1b1e" />
        </svg>
      </div>

      {/* Nav Items */}
      {navItems.map((item) => {
        const isActive = activeItem === item.key;
        return (
          <button
            key={item.key}
            onClick={() => onItemClick?.(item.key)}
            className="w-[52px] h-[52px] flex flex-col items-center justify-center rounded-lg mb-2 relative transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          >
            {renderIcon(item.icon, isActive)}
            <span className={`text-[10px] mt-1 ${isActive ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>
              {item.label}
            </span>
            {item.badge && (
              <span className="absolute -top-0.5 -right-1 text-[6px] px-1 py-0 rounded-[3px] bg-[#00c8d4] text-[#1a1b1e] font-medium leading-[10px]">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bottom buttons */}
      <div className="flex flex-col items-center gap-2 mb-4">
        {/* Member info */}
        <button className="flex flex-col items-center">
          <span className="text-[#00c8d4] text-[10px] font-medium">+100</span>
          <span className="text-[#8b8c8f] text-[10px]">1元会员</span>
        </button>
      </div>

      <div className="flex flex-col items-center gap-1">
        {/* User avatar */}
        <button className="w-[32px] h-[32px] rounded-full bg-[#3a3b3e] flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="6" r="3" stroke="#8b8c8f" strokeWidth="1.2" />
            <path d="M2 14c0-3.31 2.69-6 6-6s6 2.69 6 6" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>

        {/* Login button */}
        <button 
          onClick={onLoginClick}
          className="w-[32px] h-[32px] rounded-full bg-[rgba(0,200,212,0.1)] flex items-center justify-center hover:bg-[rgba(0,200,212,0.2)] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3l1.5 3.06L13 6.5l-2.5 2.44L11 12.5 8 10.94 5 12.5l.5-3.56L3 6.5l3.5-.44L8 3z" fill="#00c8d4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
