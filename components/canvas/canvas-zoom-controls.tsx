'use client';

// 画布左下角缩放控件（移植自 canvas-zoom-controls.tsx，去 antd 化）

import { useState, type ReactNode } from 'react';
import { Compass, Focus, HelpCircle, X } from 'lucide-react';
import { canvasTheme } from './canvas-theme';

type CanvasZoomControlsProps = {
  scale: number;
  onScaleChange: (scale: number) => void;
  onReset: () => void;
  isMiniMapOpen: boolean;
  onToggleMiniMap: () => void;
};

export function CanvasZoomControls({ scale, onScaleChange, onReset, isMiniMapOpen, onToggleMiniMap }: CanvasZoomControlsProps) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const theme = canvasTheme;
  const dockStyle = {
    background: theme.toolbar.panel,
    borderColor: theme.toolbar.border,
    color: theme.toolbar.item,
    boxShadow: '0 18px 45px rgba(0,0,0,.32)',
  };
  const activeStyle = { background: theme.toolbar.activeBg, color: theme.toolbar.activeText };

  return (
    <div
      className="absolute bottom-5 left-5 z-50"
      data-canvas-no-zoom
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <div className="flex h-12 items-center gap-1 rounded-xl border px-2 backdrop-blur" style={dockStyle}>
        <DockButton
          title={isMiniMapOpen ? '关闭小地图' : '打开小地图'}
          style={isMiniMapOpen ? activeStyle : undefined}
          onClick={onToggleMiniMap}
        >
          <Compass size={16} />
        </DockButton>
        <DockButton title="重置视图" onClick={onReset}>
          <Focus size={16} />
        </DockButton>
        <input
          type="range"
          min="5"
          max="500"
          step="1"
          value={Math.round(scale * 100)}
          className="w-24 cursor-pointer"
          style={{ accentColor: theme.toolbar.activeText }}
          onChange={(event) => onScaleChange(Number(event.target.value) / 100)}
          aria-label="放大/缩小画布"
          title="放大/缩小画布"
        />
        <span className="w-10 text-right text-xs tabular-nums" style={{ color: theme.node.muted }}>
          {Math.round(scale * 100)}%
        </span>
        <DockButton title="快捷键" style={shortcutsOpen ? activeStyle : undefined} onClick={() => setShortcutsOpen(true)}>
          <HelpCircle size={16} />
        </DockButton>
      </div>

      {shortcutsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60" onClick={() => setShortcutsOpen(false)}>
          <div
            className="w-[360px] rounded-2xl border p-5"
            style={{ background: theme.node.fill, borderColor: theme.toolbar.border }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[15px] font-medium text-white">快捷键</span>
              <button
                className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                style={{ color: theme.toolbar.item }}
                onClick={() => setShortcutsOpen(false)}
                aria-label="关闭"
              >
                <X size={15} />
              </button>
            </div>
            <div className="space-y-3 border-t pt-4 text-sm" style={{ borderColor: theme.node.stroke }}>
              <Shortcut label="拖动画布" value="平移视图" />
              <Shortcut label="滚轮" value="缩放画布" />
              <Shortcut label="双击空白处" value="新建文本节点" />
              <Shortcut label="Ctrl / Cmd + 拖动" value="框选多个节点" />
              <Shortcut label="Shift / Ctrl / Cmd + 点击" value="追加选择节点" />
              <Shortcut label="Delete / Backspace" value="删除选中" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DockButton({ title, style, onClick, children }: { title: string; style?: React.CSSProperties; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
      style={style ?? { color: canvasTheme.toolbar.item }}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Shortcut({ label, value }: { label: ReactNode; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[13px] font-medium text-white">{label}</span>
      <span className="text-[12px]" style={{ color: canvasTheme.node.muted }}>
        {value}
      </span>
    </div>
  );
}
