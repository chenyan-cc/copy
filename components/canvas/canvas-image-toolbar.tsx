'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageSquarePlus,
  Maximize2,
  Sparkles,
  User,
  Type,
  RotateCcw,
  MoreHorizontal,
  Download,
  Paintbrush,
  Eraser,
  Sliders,
  Video,
  RefreshCw,
} from 'lucide-react';
import { canvasTheme, type CanvasNodeData, type ViewportTransform } from './canvas-theme';

type CanvasImageToolbarProps = {
  node: CanvasNodeData;
  viewport: ViewportTransform;
  onAddToChat: () => void;
  onExpandImage: () => void;
  onUpscale: () => void;
  onRemoveBg: () => void;
  onEditText: () => void;
  onMultiAngle: () => void;
  onInpaint: () => void;
  onEraser: () => void;
  onFineTune: () => void;
  onGenerateVideo: () => void;
  onRegenerate: () => void;
  onDownload: () => void;
};

type DropdownItem = {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
};

export default function CanvasImageToolbar({
  node,
  viewport,
  onAddToChat,
  onExpandImage,
  onUpscale,
  onRemoveBg,
  onEditText,
  onMultiAngle,
  onInpaint,
  onEraser,
  onFineTune,
  onGenerateVideo,
  onRegenerate,
  onDownload,
}: CanvasImageToolbarProps) {
  const theme = canvasTheme;
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  // 计算节点中心屏幕坐标
  const centerX = viewport.x + (node.position.x + node.width / 2) * viewport.k;
  const topY = viewport.y + node.position.y * viewport.k;

  // 点击外部关闭下拉菜单
  useEffect(() => {
    if (!moreOpen) return;
    const handler = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [moreOpen]);

  const dropdownItems: DropdownItem[] = [
    { icon: <Paintbrush size={14} />, label: '局部重绘', onClick: onInpaint },
    { icon: <Eraser size={14} />, label: '消除笔', onClick: onEraser },
    { icon: <Sliders size={14} />, label: '画面微调', onClick: onFineTune },
    { icon: <Video size={14} />, label: '生成视频', onClick: onGenerateVideo },
  ];

  return (
    <>
      {/* 顶部工具栏 */}
      <div
        className="absolute z-[90] flex items-center rounded-xl border px-2 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
        style={{
          left: centerX,
          top: topY - 48,
          transform: 'translateX(-50%)',
          background: 'rgba(30, 31, 36, 0.95)',
          borderColor: 'rgba(255,255,255,0.08)',
          backdropFilter: 'blur(12px)',
        }}
        data-canvas-no-zoom
      >
        {/* 添加到对话 */}
        <ToolbarItem icon={<MessageSquarePlus size={14} />} label="添加到对话" onClick={onAddToChat} />
        <ToolbarDivider />
        {/* 扩图 */}
        <ToolbarItem icon={<Maximize2 size={14} />} label="扩图" onClick={onExpandImage} />
        {/* 超清 */}
        <ToolbarItem icon={<Sparkles size={14} />} label="超清" badge="HD" onClick={onUpscale} />
        {/* 抠图 */}
        <ToolbarItem icon={<User size={14} />} label="抠图" onClick={onRemoveBg} />
        {/* 改文字 */}
        <ToolbarItem icon={<Type size={14} />} label="改文字" onClick={onEditText} />
        {/* 多角度 */}
        <ToolbarItem icon={<RotateCcw size={14} />} label="多角度" onClick={onMultiAngle} />
        <ToolbarDivider />
        {/* 更多 */}
        <div ref={moreRef} className="relative">
          <ToolbarItem
            icon={<MoreHorizontal size={14} />}
            label=""
            onClick={() => setMoreOpen(!moreOpen)}
            active={moreOpen}
          />
          {moreOpen && (
            <div
              className="absolute top-full right-0 mt-1 rounded-xl border py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
              style={{
                background: 'rgba(30, 31, 36, 0.95)',
                borderColor: 'rgba(255,255,255,0.08)',
                backdropFilter: 'blur(12px)',
                minWidth: 160,
              }}
            >
              {dropdownItems.map((item) => (
                <button
                  key={item.label}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-[13px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                  style={{ color: '#e0e0e0' }}
                  onClick={() => {
                    item.onClick();
                    setMoreOpen(false);
                  }}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <ToolbarDivider />
        {/* 下载 */}
        <ToolbarItem icon={<Download size={14} />} label="" onClick={onDownload} />
      </div>

      {/* 底部刷新按钮 */}
      <div
        className="absolute z-[90] flex items-center justify-center"
        style={{
          left: centerX,
          top: topY + node.height * viewport.k + 12,
          transform: 'translateX(-50%)',
        }}
        data-canvas-no-zoom
      >
        <button
          className="flex h-8 w-8 items-center justify-center rounded-full border shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-colors hover:bg-[rgba(255,255,255,0.08)]"
          style={{
            background: 'rgba(30, 31, 36, 0.95)',
            borderColor: 'rgba(255,255,255,0.1)',
            color: '#e0e0e0',
            backdropFilter: 'blur(12px)',
          }}
          onClick={onRegenerate}
          title="重新生成"
        >
          <RefreshCw size={14} />
        </button>
      </div>
    </>
  );
}

function ToolbarItem({
  icon,
  label,
  onClick,
  badge,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  badge?: string;
  active?: boolean;
}) {
  return (
    <button
      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.08)]"
      style={{ color: active ? '#fff' : '#b0b1b4' }}
      onClick={onClick}
    >
      {icon}
      {label && <span>{label}</span>}
      {badge && (
        <span
          className="rounded px-1 py-0.5 text-[9px] font-medium"
          style={{ background: 'rgba(255,255,255,0.12)', color: '#b0b1b4' }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="mx-1 h-4 w-px bg-[rgba(255,255,255,0.08)]" />;
}
