'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageSquarePlus,
  Maximize2,
  Sparkles,
  Type,
  MoreHorizontal,
  Download,
  Paintbrush,
  Eraser,
  RefreshCw,
  Layers,
  Play,
  RotateCcw,
  ChevronDown,
  User,
  ArrowRightLeft,
} from 'lucide-react';
import { type CanvasNodeData, type ViewportTransform } from './canvas-theme';

type ExpandPreset = 'custom' | '1.5x' | '2x' | 'square' | 'landscape' | 'portrait';

type CanvasImageToolbarProps = {
  node: CanvasNodeData;
  viewport: ViewportTransform;
  onRemoveBg: () => void;
  onEditText: () => void;
  onInpaint: () => void;
  onPanorama: () => void;
  onUpscale: () => void;
  onEraser: () => void;
  onDownload: () => void;
  onRegenerate: () => void;
  onEditElement: () => void;
  onActionGenerate: () => void;
  onExpandImage: (width: number, height: number) => void;
  onCrop: () => void;
  onRelight: () => void;
  onAdjustView: () => void;
  onReversePrompt: () => void;
  onVectorize: () => void;
  onAddToChat: (imageUrl: string) => void;
  onDetailInfo: () => void;
};

type DropdownItem = {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
};

export default function CanvasImageToolbar({
  node,
  viewport,
  onRemoveBg,
  onEditText,
  onInpaint,
  onPanorama,
  onUpscale,
  onEraser,
  onDownload,
  onRegenerate,
  onEditElement,
  onActionGenerate,
  onExpandImage,
  onCrop,
  onRelight,
  onAdjustView,
  onReversePrompt,
  onVectorize,
  onAddToChat,
  onDetailInfo,
}: CanvasImageToolbarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [upscaleOpen, setUpscaleOpen] = useState(false);
  const [expandOpen, setExpandOpen] = useState(false);
  const [expandPreset, setExpandPreset] = useState<ExpandPreset>('custom');
  const [expandW, setExpandW] = useState(String(Math.round(node.width)));
  const [expandH, setExpandH] = useState(String(Math.round(node.height)));
  const [presetOpen, setPresetOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const upscaleRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<HTMLDivElement>(null);
  const presetRef = useRef<HTMLDivElement>(null);

  // 计算节点中心屏幕坐标
  const centerX = viewport.x + (node.position.x + node.width / 2) * viewport.k;
  const topY = viewport.y + node.position.y * viewport.k;

  // 当 expandOpen 打开时，同步当前节点尺寸
  useEffect(() => {
    if (expandOpen) {
      setExpandW(String(Math.round(node.width)));
      setExpandH(String(Math.round(node.height)));
      setExpandPreset('custom');
    }
  }, [expandOpen, node.width, node.height]);

  // 点击外部关闭所有下拉/面板
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
      if (upscaleRef.current && !upscaleRef.current.contains(e.target as Node)) setUpscaleOpen(false);
      if (expandRef.current && !expandRef.current.contains(e.target as Node)) setExpandOpen(false);
      if (presetRef.current && !presetRef.current.contains(e.target as Node)) setPresetOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const moreMenuItems: DropdownItem[] = [
    { icon: <Paintbrush size={14} />, label: '局部重绘', onClick: onInpaint },
    { icon: <Eraser size={14} />, label: '消除笔', onClick: onEraser },
    { icon: <Layers size={14} />, label: '画面微调', onClick: onRelight },
    { icon: <Play size={14} />, label: '生成视频', onClick: onActionGenerate },
  ];

  const handleExpandConfirm = () => {
    const w = parseInt(expandW) || Math.round(node.width);
    const h = parseInt(expandH) || Math.round(node.height);
    onExpandImage(w, h);
    setExpandOpen(false);
  };

  const handlePresetSelect = (preset: ExpandPreset) => {
    setExpandPreset(preset);
    setPresetOpen(false);
    const curW = Math.round(node.width);
    const curH = Math.round(node.height);
    switch (preset) {
      case '1.5x':
        setExpandW(String(Math.round(curW * 1.5)));
        setExpandH(String(Math.round(curH * 1.5)));
        break;
      case '2x':
        setExpandW(String(curW * 2));
        setExpandH(String(curH * 2));
        break;
      case 'square': {
        const max = Math.max(curW, curH);
        setExpandW(String(max));
        setExpandH(String(max));
        break;
      }
      case 'landscape':
        setExpandW(String(Math.round(curH * 16 / 9)));
        setExpandH(String(curH));
        break;
      case 'portrait':
        setExpandW(String(curW));
        setExpandH(String(Math.round(curW * 16 / 9)));
        break;
      default:
        break;
    }
  };

  const presetLabels: Record<ExpandPreset, string> = {
    custom: '自定义',
    '1.5x': '1.5 倍',
    '2x': '2 倍',
    square: '正方形',
    landscape: '横屏 16:9',
    portrait: '竖屏 9:16',
  };

  return (
    <>
      {/* 顶部工具栏 */}
      <div
        className="absolute z-[90] flex items-center rounded-2xl px-2 py-1.5"
        style={{
          left: centerX,
          top: topY - 48,
          transform: 'translateX(-50%)',
          background: 'rgba(30, 31, 36, 0.9)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        }}
        data-canvas-no-zoom
      >
        {/* 添加到对话 */}
        <ToolbarItem
          icon={<MessageSquarePlus size={15} />}
          label="添加到对话"
          onClick={() => onAddToChat(node.imageUrl || '')}
        />
        <ToolbarDivider />
        {/* 扩图 */}
        <div ref={expandRef} className="relative">
          <ToolbarItem icon={<Maximize2 size={15} />} label="扩图" onClick={() => setExpandOpen(!expandOpen)} />
          {expandOpen && (
            <div
              className="absolute top-full left-0 mt-2 rounded-2xl px-3 py-2.5 flex items-center gap-2"
              style={{
                background: 'rgba(30, 31, 36, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.08)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                minWidth: 420,
              }}
            >
              {/* 扩图图标按钮 */}
              <button
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: '#ff6a00', color: '#fff' }}
                onClick={handleExpandConfirm}
                title="扩展"
              >
                <Maximize2 size={16} />
              </button>

              {/* 预设下拉 */}
              <div ref={presetRef} className="relative">
                <button
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] min-w-[90px]"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    color: '#e0e1e4',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                  onClick={() => setPresetOpen(!presetOpen)}
                >
                  {presetLabels[expandPreset]}
                  <ChevronDown size={12} style={{ color: '#6b6c70' }} />
                </button>
                {presetOpen && (
                  <div
                    className="absolute top-full left-0 mt-1 rounded-xl py-1 z-50"
                    style={{
                      background: 'rgba(30, 31, 36, 0.98)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                      minWidth: 120,
                    }}
                  >
                    {(Object.keys(presetLabels) as ExpandPreset[]).map((p) => (
                      <button
                        key={p}
                        className="flex w-full items-center px-4 py-2 text-[13px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                        style={{ color: expandPreset === p ? '#ff6a00' : '#e0e1e4' }}
                        onClick={() => handlePresetSelect(p)}
                      >
                        {presetLabels[p]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 宽度输入 */}
              <input
                type="number"
                value={expandW}
                onChange={(e) => { setExpandW(e.target.value); setExpandPreset('custom'); }}
                className="rounded-xl px-3 py-2 text-[13px] text-center outline-none"
                style={{
                  width: 80,
                  background: 'rgba(255,255,255,0.06)',
                  color: '#e0e1e4',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              />

              {/* 交换按钮 */}
              <button
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.08)]"
                style={{ color: '#6b6c70' }}
                onClick={() => {
                  const tmp = expandW;
                  setExpandW(expandH);
                  setExpandH(tmp);
                  setExpandPreset('custom');
                }}
              >
                <ArrowRightLeft size={14} />
              </button>

              {/* 高度输入 */}
              <input
                type="number"
                value={expandH}
                onChange={(e) => { setExpandH(e.target.value); setExpandPreset('custom'); }}
                className="rounded-xl px-3 py-2 text-[13px] text-center outline-none"
                style={{
                  width: 80,
                  background: 'rgba(255,255,255,0.06)',
                  color: '#e0e1e4',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              />

              {/* 取消 */}
              <button
                className="rounded-xl px-4 py-2 text-[13px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                style={{ color: '#b0b1b4', background: 'rgba(255,255,255,0.04)' }}
                onClick={() => setExpandOpen(false)}
              >
                取消
              </button>

              {/* 扩展 */}
              <button
                className="rounded-xl px-4 py-2 text-[13px] font-medium transition-colors hover:opacity-90"
                style={{ background: '#ff6a00', color: '#fff' }}
                onClick={handleExpandConfirm}
              >
                扩展
              </button>
            </div>
          )}
        </div>
        {/* 超清 */}
        <div ref={upscaleRef} className="relative">
          <ToolbarItem icon={<Sparkles size={15} />} label="超清" onClick={() => setUpscaleOpen(!upscaleOpen)} hasDropdown />
          {upscaleOpen && (
            <div
              className="absolute top-full left-0 mt-1 rounded-xl py-1.5"
              style={{
                background: 'rgba(30, 31, 36, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.08)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                minWidth: 120,
              }}
            >
              <button
                className="flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                style={{ color: '#e0e1e4' }}
                onClick={() => { onUpscale(); setUpscaleOpen(false); }}
              >
                <Sparkles size={13} />
                2x 超清
              </button>
              <button
                className="flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                style={{ color: '#e0e1e4' }}
                onClick={() => { onUpscale(); setUpscaleOpen(false); }}
              >
                <Sparkles size={13} />
                4x 超清
              </button>
            </div>
          )}
        </div>
        {/* 抠图 */}
        <ToolbarItem icon={<User size={15} />} label="抠图" onClick={onRemoveBg} />
        {/* 改文字 */}
        <ToolbarItem icon={<Type size={15} />} label="改文字" onClick={onEditText} />
        {/* 多角度 */}
        <ToolbarItem icon={<RotateCcw size={15} />} label="多角度" onClick={onAdjustView} />
        {/* 更多 */}
        <div ref={moreRef} className="relative">
          <button
            className="flex h-8 w-8 items-center justify-center rounded-xl transition-colors hover:bg-[rgba(255,255,255,0.08)]"
            style={{ color: '#b0b1b4' }}
            onClick={() => setMoreOpen(!moreOpen)}
          >
            <MoreHorizontal size={16} />
          </button>
          {moreOpen && (
            <div
              className="absolute top-full right-0 mt-1 rounded-xl py-1.5"
              style={{
                background: 'rgba(30, 31, 36, 0.95)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.08)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                minWidth: 160,
              }}
            >
              {moreMenuItems.map((item) => (
                <button
                  key={item.label}
                  className="flex w-full items-center gap-2.5 px-4 py-2.5 text-[13px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                  style={{ color: '#e0e1e4' }}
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
        <ToolbarItem icon={<Download size={15} />} label="" onClick={onDownload} />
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
          className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.1)]"
          style={{
            background: 'rgba(30, 31, 36, 0.9)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#e0e1e4',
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
  hasDropdown,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  hasDropdown?: boolean;
}) {
  return (
    <button
      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] whitespace-nowrap transition-colors hover:bg-[rgba(255,255,255,0.08)]"
      style={{ color: '#e0e1e4' }}
      onClick={onClick}
    >
      {icon}
      {label && <span>{label}</span>}
      {hasDropdown && <ChevronDown size={12} style={{ color: '#6b6c70' }} />}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="mx-1 h-4 w-px bg-[rgba(255,255,255,0.1)]" />;
}
