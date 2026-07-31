// 画布主题与类型定义（移植自 basketikun/infinite-canvas，配色适配即梦深色主题）

export type CanvasBackgroundMode = 'dots' | 'lines' | 'blank';

export type ViewportTransform = {
  x: number;
  y: number;
  k: number;
};

export type CanvasNodeType = 'text' | 'sticky' | 'image';

export type CanvasNodeData = {
  id: string;
  type: CanvasNodeType;
  position: { x: number; y: number };
  width: number;
  height: number;
  content?: string;
  imageUrl?: string;
  color?: string;
  // 走正式接口时的异步生成状态
  status?: 'generating' | 'failed';
  error?: string;
  // 分组 ID，用于成组功能
  groupId?: string;
};

// 分组数据
export type CanvasGroup = {
  id: string;
  nodeIds: string[];
  label?: string;
};

// 右键菜单项
export type ContextMenuItem = {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  divider?: boolean;
};

// 适配项目深色主题：背景 #0F0F12、面板 #1B1C21、强调色 #00c8d4
export const canvasTheme = {
  canvas: {
    background: '#0F0F12',
    dot: 'rgba(255,255,255,.22)',
    line: 'rgba(255,255,255,.07)',
    selectionStroke: '#00c8d4',
    selectionFill: 'rgba(0,200,212,.08)',
  },
  node: {
    label: '#b0b1b4',
    fill: '#1B1C21',
    panel: '#18181B',
    stroke: 'rgba(255,255,255,.08)',
    activeStroke: '#00c8d4',
    placeholder: '#8b8c8f',
    text: '#ffffff',
    muted: '#b0b1b4',
    faint: '#6b6c70',
  },
  toolbar: {
    panel: 'rgba(27,28,33,.96)',
    border: 'rgba(255,255,255,.08)',
    item: '#b0b1b4',
    itemHover: 'rgba(255,255,255,.06)',
    activeBg: 'rgba(0,200,212,.14)',
    activeText: '#00c8d4',
  },
} as const;

export const stickyColors = ['#2a4a4d', '#4d3a2a', '#3a2a4d', '#2a4d35', '#4d2a38'];

export const minimapNodeColors: Record<CanvasNodeType, string> = {
  text: '#b0b1b4',
  sticky: '#e6c25a',
  image: '#00c8d4',
};

export function createNodeId() {
  return `node-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
