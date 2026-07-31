'use client';

// 无限画布工作区：节点管理 / 框选 / 拖拽 / 本地持久化
// 交互逻辑移植自 basketikun/infinite-canvas，UI 适配即梦深色主题

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Edit, Grid3x3, Image as ImageIcon, LayoutGrid, Loader2, Minus, RefreshCw, Settings2, Sparkles, StickyNote, Trash2, Type, Upload } from 'lucide-react';
import { InfiniteCanvas } from './infinite-canvas';
import { CanvasZoomControls } from './canvas-zoom-controls';
import { Minimap } from './canvas-mini-map';
import { CanvasSettingsModal } from './canvas-settings-modal';
import {
  buildPollinationsUrl,
  defaultGenerationConfig,
  generateImageByApi,
  isApiConfigured,
  loadGenerationConfig,
  saveGenerationConfig,
  type GenerationConfig,
} from './canvas-generation';
import {
  canvasTheme,
  createNodeId,
  stickyColors,
  type CanvasBackgroundMode,
  type CanvasNodeData,
  type ViewportTransform,
} from './canvas-theme';
import CanvasChatPanel from './canvas-chat-panel';
import CanvasImageToolbar from './canvas-image-toolbar';

type SkillInput = {
  name: string;
  type: 'text' | 'select' | 'image' | 'textarea';
  required: boolean;
  placeholder?: string;
  options?: string[];
};

type Skill = {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  inputs?: SkillInput[];
  params?: Record<string, string>;
};

type CanvasWorkspaceProps = {
  projectId: string;
  title: string;
  seedImage?: string;
  skill?: Skill | null;
  onBack: () => void;
};

type SelectionRect = { x: number; y: number; w: number; h: number } | null;

const initialViewport: ViewportTransform = { x: 0, y: 0, k: 1 };

export default function CanvasWorkspace({ projectId, title, seedImage, skill, onBack }: CanvasWorkspaceProps) {
  const theme = canvasTheme;
  const storageKey = `jimeng-canvas:${projectId}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [nodes, setNodes] = useState<CanvasNodeData[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [viewport, setViewport] = useState<ViewportTransform>(initialViewport);
  const [backgroundMode, setBackgroundMode] = useState<CanvasBackgroundMode>('lines');
  const [miniMapOpen, setMiniMapOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectionRect, setSelectionRect] = useState<SelectionRect>(null);
  const [viewportSize, setViewportSize] = useState({ width: 1, height: 1 });
  const [hydrated, setHydrated] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [genConfig, setGenConfig] = useState<GenerationConfig>(defaultGenerationConfig);
  const [settingsOpen, setSettingsOpen] = useState(false);
  
  // 历史记录（撤销/重做）
  const historyRef = useRef<{ past: CanvasNodeData[][]; future: CanvasNodeData[][] }>({ past: [], future: [] });
  const [clipboard, setClipboard] = useState<CanvasNodeData[]>([]);
  
  // 右键菜单
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId?: string } | null>(null);
  
  // 节点缩放手柄
  const resizeState = useRef<{
    nodeId: string;
    corner: 'tl' | 'tr' | 'bl' | 'br';
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);
  
  // 分组状态
  const [groups, setGroups] = useState<Map<string, string[]>>(new Map());
  
  // 对话面板
  const [chatPanelOpen, setChatPanelOpen] = useState(false);
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const chatPanelRef = useRef<{ addImageReference: (url: string, prompt: string) => void }>(null);

  const dragState = useRef({
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    origins: new Map<string, { x: number; y: number }>(),
  });
  const marqueeState = useRef({ isSelecting: false, startX: 0, startY: 0 });
  // 用户是否主动删过节点：区分"真清空"和异常状态下的空数据
  const userDeletedRef = useRef(false);

  // 提交历史快照（在关键操作前调用）
  const commitHistory = useCallback(() => {
    historyRef.current.past.push(JSON.parse(JSON.stringify(nodes)));
    if (historyRef.current.past.length > 50) historyRef.current.past.shift();
    historyRef.current.future = [];
  }, [nodes]);

  const undo = useCallback(() => {
    if (historyRef.current.past.length === 0) return;
    const previous = historyRef.current.past.pop()!;
    historyRef.current.future.push(JSON.parse(JSON.stringify(nodes)));
    setNodes(previous);
    setSelectedIds([]);
  }, [nodes]);

  const redo = useCallback(() => {
    if (historyRef.current.future.length === 0) return;
    const next = historyRef.current.future.pop()!;
    historyRef.current.past.push(JSON.parse(JSON.stringify(nodes)));
    setNodes(next);
    setSelectedIds([]);
  }, [nodes]);

  // 恢复本地数据；快速开始项目首次进入时放入种子图片节点
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        // 旧数据迁移：trae-api 生图接口已失效，按原提示词换成 Pollinations 重新生成
        const migrated = (saved.nodes || []).map((node: CanvasNodeData) => {
          // 上次生成未完成就退出的节点标记为失败，可点刷新重试
          if (node.status === 'generating') return { ...node, status: 'failed' as const, error: '生成被中断，点击右上角刷新重试' };
          if (node.type !== 'image' || !node.imageUrl?.includes('trae-api')) return node;
          const promptText = node.content || new URL(node.imageUrl).searchParams.get('prompt') || 'abstract art';
          return { ...node, imageUrl: buildPollinationsUrl(promptText) };
        });
        setNodes(migrated);
        setViewport(saved.viewport || initialViewport);
        setBackgroundMode(saved.backgroundMode || 'lines');
      } else if (seedImage) {
        setNodes([
          {
            id: createNodeId(),
            type: 'image',
            position: { x: 120, y: 120 },
            width: 384,
            height: 216,
            imageUrl: seedImage,
            content: title,
          },
        ]);
      }
    } catch {
      // 数据损坏时从空画布开始
    }
    setGenConfig(loadGenerationConfig());
    setHydrated(true);
  }, [storageKey, seedImage, title]);

  // 当传入 skill 时，自动打开对话面板并启动技能工作流
  useEffect(() => {
    if (skill) {
      setActiveSkill(skill);
      setChatPanelOpen(true);
    }
  }, [skill]);

  // 防抖持久化
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      // 防护：非用户主动删除时，不用空节点覆盖已有存档（避免热更新/异常重置导致丢数据）
      if (nodes.length === 0 && !userDeletedRef.current) {
        try {
          const raw = localStorage.getItem(storageKey);
          if (raw && JSON.parse(raw)?.nodes?.length) return;
        } catch {
          // 存档损坏时照常覆盖
        }
      }
      localStorage.setItem(storageKey, JSON.stringify({ nodes, viewport, backgroundMode }));
    }, 400);
    return () => clearTimeout(timer);
  }, [nodes, viewport, backgroundMode, hydrated, storageKey]);

  // 跟踪容器尺寸（小地图需要）
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect;
      setViewportSize({ width: rect.width, height: rect.height });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Delete / Backspace 删除选中，Escape 取消选择，Ctrl+Z 撤销，Ctrl+Shift+Z 重做，Ctrl+C/V/X 复制粘贴剪切
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      
      const isCtrl = event.ctrlKey || event.metaKey;
      
      // 撤销
      if (isCtrl && event.key === 'z' && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }
      
      // 重做
      if (isCtrl && event.key === 'z' && event.shiftKey) {
        event.preventDefault();
        redo();
        return;
      }
      
      // 复制
      if (isCtrl && event.key === 'c') {
        event.preventDefault();
        if (selectedIds.length > 0) {
          const copiedNodes = nodes.filter((node) => selectedIds.includes(node.id));
          setClipboard(copiedNodes);
        }
        return;
      }
      
      // 剪切
      if (isCtrl && event.key === 'x') {
        event.preventDefault();
        if (selectedIds.length > 0) {
          const copiedNodes = nodes.filter((node) => selectedIds.includes(node.id));
          setClipboard(copiedNodes);
          commitHistory();
          userDeletedRef.current = true;
          setNodes((prev) => prev.filter((node) => !selectedIds.includes(node.id)));
          setSelectedIds([]);
        }
        return;
      }
      
      // 粘贴
      if (isCtrl && event.key === 'v') {
        event.preventDefault();
        if (clipboard.length > 0) {
          commitHistory();
          const offset = 20;
          const newNodes = clipboard.map((node) => ({
            ...node,
            id: createNodeId(),
            position: { x: node.position.x + offset, y: node.position.y + offset },
          }));
          setNodes((prev) => [...prev, ...newNodes]);
          setSelectedIds(newNodes.map((n) => n.id));
        }
        return;
      }
      
      // 成组/取消成组
      if (isCtrl && event.key === 'g') {
        event.preventDefault();
        if (selectedIds.length >= 2) {
          groupSelected();
        } else if (selectedIds.length > 0) {
          ungroupSelected();
        }
        return;
      }
      
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedIds.length) {
          commitHistory();
          userDeletedRef.current = true;
          setNodes((prev) => prev.filter((node) => !selectedIds.includes(node.id)));
          setSelectedIds([]);
        }
      }
      if (event.key === 'Escape') {
        setSelectedIds([]);
        setEditingId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, nodes, clipboard, undo, redo, commitHistory]);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - viewport.x) / viewport.k,
        y: (clientY - rect.top - viewport.y) / viewport.k,
      };
    },
    [viewport],
  );

  const addNode = (type: CanvasNodeData['type']) => {
    commitHistory();
    const center = screenToWorld(
      (containerRef.current?.getBoundingClientRect().left || 0) + viewportSize.width / 2,
      (containerRef.current?.getBoundingClientRect().top || 0) + viewportSize.height / 2,
    );
    const node = createNode(type, center.x, center.y, nodes.length);
    setNodes((prev) => [...prev, node]);
    setSelectedIds([node.id]);
    if (type !== 'image') setEditingId(node.id);
  };

  // 提示词生图：配置了 API Key 走正式接口，否则用 Pollinations 免费服务
  const runApiGeneration = useCallback(
    async (nodeId: string, promptText: string, config: GenerationConfig) => {
      try {
        const imageUrl = await generateImageByApi(config, promptText);
        setNodes((prev) => prev.map((item) => (item.id === nodeId ? { ...item, imageUrl, status: undefined, error: undefined } : item)));
      } catch (error) {
        const message = error instanceof Error ? error.message : '生成失败';
        setNodes((prev) => prev.map((item) => (item.id === nodeId ? { ...item, status: 'failed', error: message } : item)));
      }
    },
    [],
  );

  const handleGenerate = () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    commitHistory();
    const center = screenToWorld(
      (containerRef.current?.getBoundingClientRect().left || 0) + viewportSize.width / 2,
      (containerRef.current?.getBoundingClientRect().top || 0) + viewportSize.height / 2,
    );
    const useApi = isApiConfigured(genConfig);
    const node: CanvasNodeData = {
      id: createNodeId(),
      type: 'image',
      position: { x: center.x - 192 + (nodes.length % 3) * 24, y: center.y - 108 + (nodes.length % 3) * 24 },
      width: 384,
      height: 216,
      content: trimmed,
      ...(useApi ? { status: 'generating' as const } : { imageUrl: buildPollinationsUrl(trimmed) }),
    };
    setNodes((prev) => [...prev, node]);
    setSelectedIds([node.id]);
    setPrompt('');
    if (useApi) void runApiGeneration(node.id, trimmed, genConfig);
  };

  // 文本节点“生图”：用文本内容作提示词，在节点右侧生成图片节点
  const generateFromTextNode = useCallback(
    (source: CanvasNodeData) => {
      const promptText = source.content?.trim();
      if (!promptText) return;
      const useApi = isApiConfigured(genConfig);
      const node: CanvasNodeData = {
        id: createNodeId(),
        type: 'image',
        position: { x: source.position.x + source.width + 32, y: source.position.y },
        width: 384,
        height: 216,
        content: promptText,
        ...(useApi ? { status: 'generating' as const } : { imageUrl: buildPollinationsUrl(promptText) }),
      };
      setNodes((prev) => [...prev, node]);
      setSelectedIds([node.id]);
      if (useApi) void runApiGeneration(node.id, promptText, genConfig);
    },
    [genConfig, runApiGeneration],
  );

  // 节点右上角刷新：按当前配置用节点提示词重新生成
  const regenerateNode = useCallback(
    (node: CanvasNodeData) => {
      const promptText = node.content?.trim();
      if (!promptText) return;
      if (isApiConfigured(genConfig)) {
        setNodes((prev) => prev.map((item) => (item.id === node.id ? { ...item, status: 'generating', error: undefined } : item)));
        void runApiGeneration(node.id, promptText, genConfig);
      } else {
        setNodes((prev) =>
          prev.map((item) => (item.id === node.id ? { ...item, imageUrl: buildPollinationsUrl(promptText), status: undefined, error: undefined } : item)),
        );
      }
    },
    [genConfig, runApiGeneration],
  );

  const handleCanvasDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    commitHistory();
    const world = screenToWorld(event.clientX, event.clientY);
    const node = createNode('text', world.x, world.y, nodes.length, true);
    setNodes((prev) => [...prev, node]);
    setSelectedIds([node.id]);
    setEditingId(node.id);
  };

  // Ctrl / Cmd + 拖动框选
  const handleMarqueeStart = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    marqueeState.current = {
      isSelecting: true,
      startX: event.clientX - rect.left,
      startY: event.clientY - rect.top,
    };
    setSelectionRect({ x: marqueeState.current.startX, y: marqueeState.current.startY, w: 0, h: 0 });
  };

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      // 节点缩放
      if (resizeState.current) {
        const dx = (event.clientX - resizeState.current.startX) / viewport.k;
        const dy = (event.clientY - resizeState.current.startY) / viewport.k;
        const { corner, startWidth, startHeight, startPosX, startPosY, nodeId } = resizeState.current;
        
        let newWidth = startWidth;
        let newHeight = startHeight;
        let newX = startPosX;
        let newY = startPosY;
        
        if (corner === 'br') {
          newWidth = Math.max(100, startWidth + dx);
          newHeight = Math.max(60, startHeight + dy);
        } else if (corner === 'bl') {
          newWidth = Math.max(100, startWidth - dx);
          newHeight = Math.max(60, startHeight + dy);
          newX = startPosX + (startWidth - newWidth);
        } else if (corner === 'tr') {
          newWidth = Math.max(100, startWidth + dx);
          newHeight = Math.max(60, startHeight - dy);
          newY = startPosY + (startHeight - newHeight);
        } else if (corner === 'tl') {
          newWidth = Math.max(100, startWidth - dx);
          newHeight = Math.max(60, startHeight - dy);
          newX = startPosX + (startWidth - newWidth);
          newY = startPosY + (startHeight - newHeight);
        }
        
        setNodes((prev) => prev.map((node) => 
          node.id === nodeId ? { ...node, width: newWidth, height: newHeight, position: { x: newX, y: newY } } : node
        ));
        return;
      }

      // 框选
      if (marqueeState.current.isSelecting) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const currentX = event.clientX - rect.left;
        const currentY = event.clientY - rect.top;
        const { startX, startY } = marqueeState.current;
        setSelectionRect({
          x: Math.min(startX, currentX),
          y: Math.min(startY, currentY),
          w: Math.abs(currentX - startX),
          h: Math.abs(currentY - startY),
        });
        return;
      }

      // 节点拖拽
      if (dragState.current.isDragging) {
        const dx = (event.clientX - dragState.current.startX) / viewport.k;
        const dy = (event.clientY - dragState.current.startY) / viewport.k;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) dragState.current.hasMoved = true;
        setNodes((prev) =>
          prev.map((node) => {
            const origin = dragState.current.origins.get(node.id);
            if (!origin) return node;
            return { ...node, position: { x: origin.x + dx, y: origin.y + dy } };
          }),
        );
      }
    };

    const handlePointerUp = () => {
      if (resizeState.current) {
        resizeState.current = null;
        return;
      }
      
      if (marqueeState.current.isSelecting) {
        marqueeState.current.isSelecting = false;
        setSelectionRect((rect) => {
          if (rect && (rect.w > 4 || rect.h > 4)) {
            // 选中与框选区域相交的节点（屏幕坐标 → 世界坐标）
            const worldRect = {
              x: (rect.x - viewport.x) / viewport.k,
              y: (rect.y - viewport.y) / viewport.k,
              w: rect.w / viewport.k,
              h: rect.h / viewport.k,
            };
            setNodes((prev) => {
              const hits = prev
                .filter(
                  (node) =>
                    node.position.x < worldRect.x + worldRect.w &&
                    node.position.x + node.width > worldRect.x &&
                    node.position.y < worldRect.y + worldRect.h &&
                    node.position.y + node.height > worldRect.y,
                )
                .map((node) => node.id);
              setSelectedIds(hits);
              return prev;
            });
          }
          return null;
        });
      }
      dragState.current.isDragging = false;
      dragState.current.origins.clear();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [viewport]);

  const handleNodePointerDown = (event: React.PointerEvent, node: CanvasNodeData) => {
    if (event.button !== 0) return;
    event.stopPropagation();

    const isAppend = event.shiftKey || event.ctrlKey || event.metaKey;
    let nextSelected: string[];
    if (isAppend) {
      nextSelected = selectedIds.includes(node.id) ? selectedIds.filter((id) => id !== node.id) : [...selectedIds, node.id];
    } else {
      nextSelected = selectedIds.includes(node.id) ? selectedIds : [node.id];
    }
    setSelectedIds(nextSelected);
    if (editingId && editingId !== node.id) setEditingId(null);

    // 开始拖拽（记录所有选中节点初始位置）
    dragState.current = {
      isDragging: true,
      hasMoved: false,
      startX: event.clientX,
      startY: event.clientY,
      origins: new Map(
        nodes.filter((item) => nextSelected.includes(item.id)).map((item) => [item.id, { ...item.position }]),
      ),
    };
  };

  const updateNodeContent = (id: string, content: string) => {
    setNodes((prev) => prev.map((node) => (node.id === id ? { ...node, content } : node)));
  };

  const deleteSelected = () => {
    commitHistory();
    userDeletedRef.current = true;
    setNodes((prev) => prev.filter((node) => !selectedIds.includes(node.id)));
    setSelectedIds([]);
  };

  // 右键菜单处理
  const handleContextMenu = (event: React.MouseEvent, nodeId?: string) => {
    event.preventDefault();
    event.stopPropagation();
    setContextMenu({ x: event.clientX, y: event.clientY, nodeId });
  };

  const closeContextMenu = () => setContextMenu(null);

  // 节点缩放处理
  const handleResizeStart = (event: React.PointerEvent, nodeId: string, corner: 'tl' | 'tr' | 'bl' | 'br') => {
    event.stopPropagation();
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    
    commitHistory();
    resizeState.current = {
      nodeId,
      corner,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: node.width,
      startHeight: node.height,
      startPosX: node.position.x,
      startPosY: node.position.y,
    };
  };

  // 图片上传处理
  const handleImageUpload = (nodeId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string;
      setNodes((prev) => prev.map((node) => (node.id === nodeId ? { ...node, imageUrl, type: 'image' } : node)));
    };
    reader.readAsDataURL(file);
  };

  // 成组功能
  const groupSelected = useCallback(() => {
    if (selectedIds.length < 2) return;
    commitHistory();
    const groupId = createNodeId();
    setGroups((prev) => {
      const next = new Map(prev);
      next.set(groupId, [...selectedIds]);
      return next;
    });
    // 更新节点的 groupId
    setNodes((prev) => prev.map((node) => 
      selectedIds.includes(node.id) ? { ...node, groupId } : node
    ));
  }, [selectedIds, commitHistory]);

  const ungroupSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    commitHistory();
    // 找到选中节点所属的组
    const groupIdsToRemove = new Set<string>();
    groups.forEach((nodeIds, groupId) => {
      if (nodeIds.some((id) => selectedIds.includes(id))) {
        groupIdsToRemove.add(groupId);
      }
    });
    // 移除这些组
    setGroups((prev) => {
      const next = new Map(prev);
      groupIdsToRemove.forEach((id) => next.delete(id));
      return next;
    });
    // 清除节点的 groupId
    setNodes((prev) => prev.map((node) => 
      selectedIds.includes(node.id) ? { ...node, groupId: undefined } : node
    ));
  }, [selectedIds, groups, commitHistory]);

  // 图生图功能：基于参考图生成新图
  const generateFromImage = useCallback(
    async (sourceNode: CanvasNodeData, promptText: string) => {
      if (!sourceNode.imageUrl) return;
      commitHistory();
      const useApi = isApiConfigured(genConfig);
      const node: CanvasNodeData = {
        id: createNodeId(),
        type: 'image',
        position: { x: sourceNode.position.x + sourceNode.width + 32, y: sourceNode.position.y },
        width: 384,
        height: 216,
        content: promptText || '图生图',
        ...(useApi ? { status: 'generating' as const } : { imageUrl: buildPollinationsUrl(promptText || 'abstract art') }),
      };
      setNodes((prev) => [...prev, node]);
      setSelectedIds([node.id]);
      if (useApi) {
        // TODO: 实现真正的图生图 API 调用
        // 目前使用 Pollinations 作为保底方案
        void runApiGeneration(node.id, promptText || 'abstract art', genConfig);
      }
    },
    [genConfig, runApiGeneration, commitHistory],
  );

  const toolButton = (active: boolean) =>
    ({
      color: active ? theme.toolbar.activeText : theme.toolbar.item,
      background: active ? theme.toolbar.activeBg : 'transparent',
    }) as React.CSSProperties;

  return (
    <div className="relative flex h-full flex-1 flex-col overflow-hidden" style={{ background: theme.canvas.background }}>
      {/* 顶栏 */}
      <div
        className="z-50 flex h-12 shrink-0 items-center justify-between border-b px-3"
        style={{ background: theme.toolbar.panel, borderColor: theme.toolbar.border }}
      >
        <div className="flex items-center gap-2">
          <button
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: theme.toolbar.item }}
            onClick={onBack}
            aria-label="返回"
          >
            <ArrowLeft size={16} />
          </button>
          <span className="text-[13px] font-medium text-white">{title}</span>
          <span className="text-[11px]" style={{ color: theme.node.faint }}>
            {nodes.length} 个节点 · 自动保存
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[11px]" style={{ color: isApiConfigured(genConfig) ? theme.toolbar.activeText : theme.node.faint }}>
            {isApiConfigured(genConfig) ? '正式接口' : '免费生图'}
          </span>
          <button
            title="AI 助手"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: chatPanelOpen ? theme.toolbar.activeText : theme.toolbar.item }}
            onClick={() => setChatPanelOpen((v) => !v)}
          >
            <Sparkles size={15} />
          </button>
          <button
            title="生图模型配置"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: theme.toolbar.item }}
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 size={15} />
          </button>
          <div className="mx-1 h-4 w-px" style={{ background: theme.toolbar.border }} />
          <button
            title="线条网格"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={toolButton(backgroundMode === 'lines')}
            onClick={() => setBackgroundMode('lines')}
          >
            <Grid3x3 size={15} />
          </button>
          <button
            title="点状网格"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={toolButton(backgroundMode === 'dots')}
            onClick={() => setBackgroundMode('dots')}
          >
            <LayoutGrid size={15} />
          </button>
          <button
            title="纯色背景"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={toolButton(backgroundMode === 'blank')}
            onClick={() => setBackgroundMode('blank')}
          >
            <Minus size={15} />
          </button>
        </div>
      </div>

      {/* 画布区域 */}
      <div className="relative flex flex-1 overflow-hidden" onContextMenu={(e) => handleContextMenu(e)}>
        {/* 左侧对话面板 */}
        {chatPanelOpen && (
          <div
            className="shrink-0 z-40 flex flex-col border-r"
            style={{
              width: 340,
              background: '#1B1C21',
              borderColor: theme.toolbar.border,
            }}
          >
            <CanvasChatPanel
              ref={chatPanelRef}
              skill={activeSkill}
              onGenerate={(promptText, imageUrl, nodeWidth, nodeHeight) => {
                if (imageUrl) {
                  commitHistory();
                  const center = screenToWorld(
                    (containerRef.current?.getBoundingClientRect().left || 0) + viewportSize.width / 2,
                    (containerRef.current?.getBoundingClientRect().top || 0) + viewportSize.height / 2,
                  );
                  // 根据实际尺寸计算节点大小（按比例缩放，最大宽度 500）
                  const maxW = 500;
                  const w = nodeWidth || 768;
                  const h = nodeHeight || 432;
                  const scale = Math.min(maxW / w, 1);
                  const finalW = Math.round(w * scale);
                  const finalH = Math.round(h * scale);
                  const node: CanvasNodeData = {
                    id: createNodeId(),
                    type: 'image',
                    position: { x: center.x - finalW / 2, y: center.y - finalH / 2 },
                    width: finalW,
                    height: finalH,
                    content: promptText,
                    imageUrl,
                  };
                  setNodes((prev) => [...prev, node]);
                  setSelectedIds([node.id]);
                } else if (promptText.trim()) {
                  handleGenerate();
                }
              }}
              onSkillComplete={() => {}}
            />
          </div>
        )}
        <div className="relative flex-1 overflow-hidden">
        <InfiniteCanvas
          containerRef={containerRef}
          viewport={viewport}
          backgroundMode={backgroundMode}
          onViewportChange={setViewport}
          onCanvasMouseDown={handleMarqueeStart}
          onCanvasDeselect={() => {
            setSelectedIds([]);
            setEditingId(null);
          }}
          onCanvasDoubleClick={handleCanvasDoubleClick}
        >
          {nodes.map((node) => (
            <CanvasNode
              key={node.id}
              node={node}
              selected={selectedIds.includes(node.id)}
              editing={editingId === node.id}
              onPointerDown={(event) => handleNodePointerDown(event, node)}
              onStartEdit={() => setEditingId(node.id)}
              onContentChange={(content) => updateNodeContent(node.id, content)}
              onEndEdit={() => setEditingId(null)}
              onRegenerate={() => regenerateNode(node)}
              onGenerateImage={() => generateFromTextNode(node)}
              onContextMenu={(event) => handleContextMenu(event, node.id)}
              onResizeStart={(event, corner) => handleResizeStart(event, node.id, corner)}
              onImageUpload={(file) => handleImageUpload(node.id, file)}
            />
          ))}
        </InfiniteCanvas>

        {/* 框选矩形（屏幕坐标） */}
        {selectionRect && (
          <div
            className="pointer-events-none absolute z-40 border"
            style={{
              left: selectionRect.x,
              top: selectionRect.y,
              width: selectionRect.w,
              height: selectionRect.h,
              borderColor: theme.canvas.selectionStroke,
              background: theme.canvas.selectionFill,
            }}
          />
        )}

        {/* 左侧工具栏 */}
        <div
          className="absolute left-5 top-1/2 z-50 flex -translate-y-1/2 flex-col gap-1 rounded-xl border p-1.5 backdrop-blur"
          style={{ background: theme.toolbar.panel, borderColor: theme.toolbar.border, boxShadow: '0 18px 45px rgba(0,0,0,.32)' }}
          data-canvas-no-zoom
          onPointerDown={(event) => event.stopPropagation()}
        >
          <ToolButton title="文本" onClick={() => addNode('text')}>
            <Type size={16} />
          </ToolButton>
          <ToolButton title="便签" onClick={() => addNode('sticky')}>
            <StickyNote size={16} />
          </ToolButton>
          <ToolButton title="图片" onClick={() => addNode('image')}>
            <ImageIcon size={16} />
          </ToolButton>
          {selectedIds.length > 0 && (
            <>
              <div className="mx-1 my-0.5 h-px" style={{ background: theme.toolbar.border }} />
              <ToolButton title={`删除选中（${selectedIds.length}）`} onClick={deleteSelected} danger>
                <Trash2 size={16} />
              </ToolButton>
            </>
          )}
        </div>

        {/* 底部生成栏 — 对话面板打开时隐藏，由对话面板替代输入 */}
        {!chatPanelOpen && (
        <div
          className="absolute bottom-5 left-1/2 z-50 flex w-[520px] max-w-[70%] -translate-x-1/2 items-center gap-2 rounded-2xl border py-2 pl-4 pr-2 backdrop-blur"
          style={{ background: theme.toolbar.panel, borderColor: theme.toolbar.border, boxShadow: '0 18px 45px rgba(0,0,0,.32)' }}
          data-canvas-no-zoom
          onPointerDown={(event) => event.stopPropagation()}
        >
          <Sparkles size={15} style={{ color: theme.toolbar.activeText, flexShrink: 0 }} />
          <input
            type="text"
            value={prompt}
            placeholder="描述想生成的画面，回车生成到画布..."
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
            style={{ color: theme.node.text }}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleGenerate();
              event.stopPropagation();
            }}
          />
          <button
            type="button"
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12px] font-medium transition-opacity disabled:opacity-40"
            style={{ background: theme.toolbar.activeText, color: '#0F0F12' }}
            disabled={!prompt.trim()}
            onClick={handleGenerate}
          >
            生成
          </button>
        </div>
        )}

        {/* 缩放控件 + 小地图 */}
        <CanvasZoomControls
          scale={viewport.k}
          onScaleChange={(k) => {
            // 以画布中心为锚点缩放
            const centerX = viewportSize.width / 2;
            const centerY = viewportSize.height / 2;
            const worldX = (centerX - viewport.x) / viewport.k;
            const worldY = (centerY - viewport.y) / viewport.k;
            setViewport({ x: centerX - worldX * k, y: centerY - worldY * k, k });
          }}
          onReset={() => setViewport(initialViewport)}
          isMiniMapOpen={miniMapOpen}
          onToggleMiniMap={() => setMiniMapOpen((open) => !open)}
        />
        {miniMapOpen && <Minimap nodes={nodes} viewport={viewport} viewportSize={viewportSize} onViewportChange={setViewport} />}

        {/* 生图模型配置 */}
        {settingsOpen && (
          <CanvasSettingsModal
            config={genConfig}
            onSave={(next) => {
              setGenConfig(next);
              saveGenerationConfig(next);
            }}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {/* 空画布提示 */}
        {hydrated && nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="text-[13px]" style={{ color: theme.node.faint }}>
              在下方输入提示词生成图片，双击空白处新建文本，或使用左侧工具栏添加内容
            </p>
          </div>
        )}

        {/* 右键菜单 */}
        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            nodeId={contextMenu.nodeId}
            onClose={closeContextMenu}
            onDelete={() => {
              if (contextMenu.nodeId) {
                commitHistory();
                userDeletedRef.current = true;
                setNodes((prev) => prev.filter((n) => n.id !== contextMenu.nodeId));
                setSelectedIds((prev) => prev.filter((id) => id !== contextMenu.nodeId));
              } else if (selectedIds.length > 0) {
                deleteSelected();
              }
              closeContextMenu();
            }}
            onDuplicate={() => {
              if (contextMenu.nodeId) {
                commitHistory();
                const node = nodes.find((n) => n.id === contextMenu.nodeId);
                if (node) {
                  const newNode = { ...node, id: createNodeId(), position: { x: node.position.x + 20, y: node.position.y + 20 } };
                  setNodes((prev) => [...prev, newNode]);
                  setSelectedIds([newNode.id]);
                }
              }
              closeContextMenu();
            }}
            onGenerateImage={() => {
              if (contextMenu.nodeId) {
                const node = nodes.find((n) => n.id === contextMenu.nodeId);
                if (node && node.type === 'text') {
                  generateFromTextNode(node);
                } else if (node && node.type === 'image' && node.imageUrl) {
                  generateFromImage(node, node.content || 'abstract art');
                }
              }
              closeContextMenu();
            }}
            onEditText={() => {
              if (contextMenu.nodeId) {
                const node = nodes.find((n) => n.id === contextMenu.nodeId);
                if (node && node.type !== 'image') {
                  setSelectedIds([contextMenu.nodeId]);
                  setEditingId(contextMenu.nodeId);
                }
              }
              closeContextMenu();
            }}
            onAddTextNode={() => {
              if (!contextMenu.nodeId) {
                commitHistory();
                const world = screenToWorld(contextMenu.x, contextMenu.y);
                const node = createNode('text', world.x, world.y, nodes.length, true);
                setNodes((prev) => [...prev, node]);
                setSelectedIds([node.id]);
                setEditingId(node.id);
              }
              closeContextMenu();
            }}
            onAddImageNode={() => {
              if (!contextMenu.nodeId) {
                commitHistory();
                const world = screenToWorld(contextMenu.x, contextMenu.y);
                const node = createNode('image', world.x, world.y, nodes.length, true);
                setNodes((prev) => [...prev, node]);
                setSelectedIds([node.id]);
              }
              closeContextMenu();
            }}
            onAddStickyNode={() => {
              if (!contextMenu.nodeId) {
                commitHistory();
                const world = screenToWorld(contextMenu.x, contextMenu.y);
                const node = createNode('sticky', world.x, world.y, nodes.length, true);
                setNodes((prev) => [...prev, node]);
                setSelectedIds([node.id]);
                setEditingId(node.id);
              }
              closeContextMenu();
            }}
            onPaste={() => {
              if (!contextMenu.nodeId && clipboard.length > 0) {
                commitHistory();
                const offset = 20;
                const newNodes = clipboard.map((node) => ({
                  ...node,
                  id: createNodeId(),
                  position: { x: node.position.x + offset, y: node.position.y + offset },
                }));
                setNodes((prev) => [...prev, ...newNodes]);
                setSelectedIds(newNodes.map((n) => n.id));
              }
              closeContextMenu();
            }}
            onSelectAll={() => {
              if (!contextMenu.nodeId) {
                setSelectedIds(nodes.map((n) => n.id));
              }
              closeContextMenu();
            }}
          />
        )}

        {/* 选中工具条 */}
        {selectedIds.length > 0 && !contextMenu && (() => {
          const selectedNode = selectedIds.length === 1 ? nodes.find((n) => n.id === selectedIds[0]) : null;
          const isImageNode = selectedNode?.type === 'image' && selectedNode?.imageUrl;

          if (isImageNode) {
            return (
              <CanvasImageToolbar
                node={selectedNode!}
                viewport={viewport}
                onAddToChat={(imageUrl: string) => {
                  setChatPanelOpen(true);
                  // 将图片引用传递给对话面板
                  if (imageUrl && chatPanelRef.current) {
                    chatPanelRef.current.addImageReference(imageUrl, selectedNode!.content || '');
                  }
                }}
                onExpandImage={(w: number, h: number) => {
                  commitHistory();
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id
                        ? { ...n, width: w, height: h }
                        : n,
                    ),
                  );
                }}
                onUpscale={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'high quality detailed image';
                  const upscaledUrl = buildPollinationsUrl(promptText, 1024, 1024);
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: upscaledUrl } : n,
                    ),
                  );
                }}
                onRemoveBg={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'object isolated on white background';
                  const noBgUrl = buildPollinationsUrl(promptText + ' isolated white background');
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: noBgUrl } : n,
                    ),
                  );
                }}
                onEditText={() => setEditingId(selectedNode!.id)}
                onInpaint={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'redraw parts of image';
                  const newUrl = buildPollinationsUrl(promptText + ' detailed redraw');
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: newUrl } : n,
                    ),
                  );
                }}
                onPanorama={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'panorama wide angle view';
                  const newUrl = buildPollinationsUrl(promptText + ' panoramic wide angle 360 view', 1536, 512);
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: newUrl, width: 600, height: 200 } : n,
                    ),
                  );
                }}
                onEraser={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'clean image without unwanted elements';
                  const newUrl = buildPollinationsUrl(promptText + ' clean minimal');
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: newUrl } : n,
                    ),
                  );
                }}
                onDownload={() => {
                  if (selectedNode!.imageUrl) {
                    const link = document.createElement('a');
                    link.href = selectedNode!.imageUrl;
                    link.download = `canvas-image-${selectedNode!.id}.png`;
                    link.target = '_blank';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }
                }}
                onRegenerate={() => {
                  const promptText = selectedNode!.content || 'regenerate image';
                  const newUrl = buildPollinationsUrl(promptText);
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: newUrl } : n,
                    ),
                  );
                }}
                onEditElement={() => {
                  setEditingId(selectedNode!.id);
                }}
                onActionGenerate={() => {
                  const promptText = selectedNode!.content || 'animated action pose';
                  alert('动作生成功能即将上线，提示词：' + promptText);
                }}
                onCrop={() => {
                  commitHistory();
                  const newW = selectedNode!.width * 0.75;
                  const newH = selectedNode!.height * 0.75;
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id
                        ? { ...n, width: newW, height: newH, position: { x: n.position.x + (n.width - newW) / 2, y: n.position.y + (n.height - newH) / 2 } }
                        : n,
                    ),
                  );
                }}
                onRelight={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'dramatic lighting';
                  const newUrl = buildPollinationsUrl(promptText + ' dramatic studio lighting');
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: newUrl } : n,
                    ),
                  );
                }}
                onAdjustView={() => {
                  commitHistory();
                  const promptText = selectedNode!.content || 'different perspective';
                  const views = ['bird eye view', 'worm eye view', 'dutch angle', 'over the shoulder'];
                  const randomView = views[Math.floor(Math.random() * views.length)];
                  const newUrl = buildPollinationsUrl(promptText + ' ' + randomView);
                  setNodes((prev) =>
                    prev.map((n) =>
                      n.id === selectedNode!.id ? { ...n, imageUrl: newUrl } : n,
                    ),
                  );
                }}
                onReversePrompt={() => {
                  const promptText = selectedNode!.content || '（无提示词）';
                  alert('反推提示词：' + promptText);
                }}
                onVectorize={() => {
                  alert('矢量化功能即将上线');
                }}
                onDetailInfo={() => {
                  const info = `节点ID: ${selectedNode!.id}\n尺寸: ${selectedNode!.width}×${selectedNode!.height}\n位置: (${Math.round(selectedNode!.position.x)}, ${Math.round(selectedNode!.position.y)})\n提示词: ${selectedNode!.content || '（无）'}`;
                  alert(info);
                }}
              />
            );
          }

          return (
            <SelectionToolbar
              selectedIds={selectedIds}
              nodes={nodes}
              viewport={viewport}
              onDelete={deleteSelected}
              onDuplicate={() => {
                commitHistory();
                const newNodes = selectedIds
                  .map((id) => nodes.find((n) => n.id === id))
                  .filter((n): n is CanvasNodeData => n !== undefined)
                  .map((node) => ({ ...node, id: createNodeId(), position: { x: node.position.x + 20, y: node.position.y + 20 } }));
                setNodes((prev) => [...prev, ...newNodes]);
                setSelectedIds(newNodes.map((n) => n.id));
              }}
              onGenerateImage={() => {
                if (selectedIds.length === 1) {
                  const node = nodes.find((n) => n.id === selectedIds[0]);
                  if (node && node.type === 'text') {
                    generateFromTextNode(node);
                  } else if (node && node.type === 'image' && node.imageUrl) {
                    generateFromImage(node, node.content || 'abstract art');
                  }
                }
              }}
              onGroup={groupSelected}
              onUngroup={ungroupSelected}
            />
          );
        })()}
        </div>
      </div>
    </div>
  );
}

function ToolButton({ title, onClick, danger, children }: { title: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
      style={{ color: danger ? '#f87171' : canvasTheme.toolbar.item }}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function createNode(type: CanvasNodeData['type'], centerX: number, centerY: number, index: number, atPoint = false): CanvasNodeData {
  const size = type === 'image' ? { width: 384, height: 216 } : type === 'sticky' ? { width: 200, height: 200 } : { width: 260, height: 120 };
  const position = atPoint
    ? { x: centerX, y: centerY }
    : { x: centerX - size.width / 2 + (index % 3) * 24, y: centerY - size.height / 2 + (index % 3) * 24 };

  // 默认图片节点用不同风格的提示词，避免多个节点生成相同图
  const defaultPrompts = [
    'abstract gradient art cyan dark',
    'minimal geometric pattern dark teal',
    'flowing ink texture cyan black',
    'soft light waves dark background',
    'crystal fragments cyan glow dark',
  ];

  return {
    id: createNodeId(),
    type,
    position,
    ...size,
    content: '',
    color: type === 'sticky' ? stickyColors[index % stickyColors.length] : undefined,
    imageUrl: type === 'image' ? buildPollinationsUrl(defaultPrompts[index % defaultPrompts.length]) : undefined,
  };
}

function ContextMenu({
  x,
  y,
  nodeId,
  onClose,
  onDelete,
  onDuplicate,
  onGenerateImage,
  onEditText,
  onAddTextNode,
  onAddImageNode,
  onAddStickyNode,
  onPaste,
  onSelectAll,
}: {
  x: number;
  y: number;
  nodeId?: string;
  onClose: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onGenerateImage: () => void;
  onEditText: () => void;
  onAddTextNode?: () => void;
  onAddImageNode?: () => void;
  onAddStickyNode?: () => void;
  onPaste?: () => void;
  onSelectAll?: () => void;
}) {
  const theme = canvasTheme;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (!target.closest('[data-context-menu]')) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  // 节点右键菜单
  if (nodeId) {
    return (
      <div
        data-context-menu
        className="fixed z-[100] min-w-[160px] rounded-xl border py-1 shadow-2xl"
        style={{
          left: x,
          top: y,
          background: theme.toolbar.panel,
          borderColor: theme.toolbar.border,
        }}
      >
        <button
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          style={{ color: theme.node.text }}
          onClick={onDuplicate}
        >
          <Copy size={14} />
          复制
        </button>
        <button
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          style={{ color: theme.node.text }}
          onClick={onEditText}
        >
          <Edit size={14} />
          编辑
        </button>
        <button
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          style={{ color: theme.node.text }}
          onClick={onGenerateImage}
        >
          <ImageIcon size={14} />
          生图
        </button>
        <div className="my-1 h-px" style={{ background: theme.toolbar.border }} />
        <button
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          style={{ color: '#f87171' }}
          onClick={onDelete}
        >
          <Trash2 size={14} />
          删除
        </button>
      </div>
    );
  }

  // 空白处右键菜单
  return (
    <div
      data-context-menu
      className="fixed z-[100] min-w-[180px] rounded-xl border py-1 shadow-2xl"
      style={{
        left: x,
        top: y,
        background: theme.toolbar.panel,
        borderColor: theme.toolbar.border,
      }}
    >
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        style={{ color: theme.node.text }}
        onClick={onAddTextNode}
      >
        <Type size={14} />
        新建文本
      </button>
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        style={{ color: theme.node.text }}
        onClick={onAddImageNode}
      >
        <ImageIcon size={14} />
        新建图片
      </button>
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        style={{ color: theme.node.text }}
        onClick={onAddStickyNode}
      >
        <StickyNote size={14} />
        新建便签
      </button>
      <div className="my-1 h-px" style={{ background: theme.toolbar.border }} />
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        style={{ color: theme.node.text }}
        onClick={onPaste}
      >
        <Copy size={14} />
        粘贴
      </button>
      <button
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
        style={{ color: theme.node.text }}
        onClick={onSelectAll}
      >
        <LayoutGrid size={14} />
        全选
      </button>
    </div>
  );
}

function SelectionToolbar({
  selectedIds,
  nodes,
  viewport,
  onDelete,
  onDuplicate,
  onGenerateImage,
  onGroup,
  onUngroup,
}: {
  selectedIds: string[];
  nodes: CanvasNodeData[];
  viewport: ViewportTransform;
  onDelete: () => void;
  onDuplicate: () => void;
  onGenerateImage: () => void;
  onGroup?: () => void;
  onUngroup?: () => void;
}) {
  const theme = canvasTheme;
  const selectedNodes = nodes.filter((n) => selectedIds.includes(n.id));
  
  // 计算选中节点的中心位置（屏幕坐标）
  const centerX = selectedNodes.reduce((sum, n) => sum + n.position.x + n.width / 2, 0) / selectedNodes.length;
  const centerY = selectedNodes.reduce((sum, n) => sum + n.position.y, 0) / selectedNodes.length;
  
  const screenX = viewport.x + centerX * viewport.k;
  const screenY = viewport.y + centerY * viewport.k - 50;
  
  const hasText = selectedNodes.some((n) => n.type === 'text');
  const canGroup = selectedIds.length >= 2;
  const canUngroup = selectedIds.some((id) => {
    const node = nodes.find((n) => n.id === id);
    return node?.groupId !== undefined;
  });

  return (
    <div
      className="absolute z-[90] flex items-center gap-1 rounded-full border px-3 py-2 shadow-[0_8px_28px_rgba(15,23,42,.12)]"
      style={{
        left: screenX,
        top: screenY,
        transform: 'translateX(-50%)',
        background: '#ffffff',
        borderColor: 'rgba(0,0,0,0.1)',
      }}
      data-canvas-no-zoom
    >
      <ToolbarButton
        icon={<Copy size={14} />}
        label="复制"
        onClick={onDuplicate}
      />
      {hasText && (
        <ToolbarButton
          icon={<ImageIcon size={14} />}
          label="生图"
          onClick={onGenerateImage}
        />
      )}
      {canGroup && (
        <ToolbarButton
          icon={<LayoutGrid size={14} />}
          label="成组"
          onClick={onGroup}
        />
      )}
      {canUngroup && (
        <ToolbarButton
          icon={<LayoutGrid size={14} />}
          label="取消成组"
          onClick={onUngroup}
        />
      )}
      <div className="mx-1 h-4 w-px bg-[rgba(0,0,0,0.1)]" />
      <button
        className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] transition-colors hover:bg-[rgba(0,0,0,0.05)]"
        style={{ color: '#f87171' }}
        onClick={onDelete}
      >
        <Trash2 size={14} />
        删除
      </button>
    </div>
  );
}

function ToolbarButton({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] transition-colors hover:bg-[rgba(0,0,0,0.05)]"
      style={{ color: danger ? '#f87171' : '#242529' }}
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}

function CanvasNode({
  node,
  selected,
  editing,
  onPointerDown,
  onStartEdit,
  onContentChange,
  onEndEdit,
  onRegenerate,
  onGenerateImage,
  onContextMenu,
  onResizeStart,
  onImageUpload,
}: {
  node: CanvasNodeData;
  selected: boolean;
  editing: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
  onStartEdit: () => void;
  onContentChange: (content: string) => void;
  onEndEdit: () => void;
  onRegenerate: () => void;
  onGenerateImage: () => void;
  onContextMenu: (event: React.MouseEvent) => void;
  onResizeStart: (event: React.PointerEvent, corner: 'tl' | 'tr' | 'bl' | 'br') => void;
  onImageUpload: (file: File) => void;
}) {
  const theme = canvasTheme;
  const border = selected ? theme.node.activeStroke : theme.node.stroke;
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  // Pollinations 限制并发，多节点同时生成时部分请求会失败，错峰自动重试几次
  const retryCount = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(retryTimer.current), []);

  const handleImageError = () => {
    if (retryCount.current < 3) {
      retryCount.current += 1;
      retryTimer.current = setTimeout(() => setRefreshKey((key) => key + 1), 3000 + retryCount.current * 4000);
    } else {
      setImageFailed(true);
    }
  };

  // 重新生成后 imageUrl 会变化，重置加载状态
  useEffect(() => {
    setImageLoaded(false);
    setImageFailed(false);
    retryCount.current = 0;
  }, [node.imageUrl]);

  // 拖拽上传处理
  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        onImageUpload(file);
      }
    }
  };

  const failed = node.status === 'failed' || imageFailed;
  const generating = node.status === 'generating';

  return (
    <div
      data-node-id={node.id}
      className="absolute cursor-move rounded-xl border transition-shadow"
      style={{
        left: node.position.x,
        top: node.position.y,
        width: node.width,
        height: node.height,
        borderColor: isDragOver ? theme.toolbar.activeText : border,
        background: node.type === 'sticky' ? node.color : theme.node.fill,
        boxShadow: selected ? `0 0 0 1px ${theme.node.activeStroke}, 0 12px 32px rgba(0,0,0,.4)` : '0 8px 24px rgba(0,0,0,.25)',
      }}
      onPointerDown={onPointerDown}
      onDoubleClick={(event) => {
        event.stopPropagation();
        if (node.type !== 'image') onStartEdit();
      }}
      onContextMenu={onContextMenu}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* 缩放手柄 - 四角 */}
      {selected && (
        <>
          <div
            className="absolute -left-1.5 -top-1.5 z-20 h-3 w-3 cursor-nwse-resize rounded-full border"
            style={{ background: theme.toolbar.activeText, borderColor: theme.canvas.background }}
            onPointerDown={(e) => { e.stopPropagation(); onResizeStart(e, 'tl'); }}
          />
          <div
            className="absolute -right-1.5 -top-1.5 z-20 h-3 w-3 cursor-nesw-resize rounded-full border"
            style={{ background: theme.toolbar.activeText, borderColor: theme.canvas.background }}
            onPointerDown={(e) => { e.stopPropagation(); onResizeStart(e, 'tr'); }}
          />
          <div
            className="absolute -bottom-1.5 -left-1.5 z-20 h-3 w-3 cursor-nesw-resize rounded-full border"
            style={{ background: theme.toolbar.activeText, borderColor: theme.canvas.background }}
            onPointerDown={(e) => { e.stopPropagation(); onResizeStart(e, 'bl'); }}
          />
          <div
            className="absolute -bottom-1.5 -right-1.5 z-20 h-3 w-3 cursor-nwse-resize rounded-full border"
            style={{ background: theme.toolbar.activeText, borderColor: theme.canvas.background }}
            onPointerDown={(e) => { e.stopPropagation(); onResizeStart(e, 'br'); }}
          />
        </>
      )}

      {/* 拖拽上传遮罩 */}
      {isDragOver && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center rounded-xl"
          style={{ background: 'rgba(0,200,212,.12)', border: `2px dashed ${theme.toolbar.activeText}` }}
        >
          <div className="flex flex-col items-center gap-1">
            <Upload size={20} style={{ color: theme.toolbar.activeText }} />
            <span className="text-[11px]" style={{ color: theme.toolbar.activeText }}>释放上传图片</span>
          </div>
        </div>
      )}

      {/* 文本节点右上角"生图"按钮：用文本内容作提示词生成图片（参考 canvas.best） */}
      {node.type === 'text' && (
        <button
          type="button"
          title="用文本内容生成图片"
          className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition-colors hover:bg-[rgba(255,255,255,0.1)] disabled:opacity-40"
          style={{ background: 'rgba(15,15,18,.78)', borderColor: theme.toolbar.border, color: theme.node.muted }}
          disabled={!node.content?.trim()}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onGenerateImage();
          }}
        >
          <ImageIcon size={11} />
          生图
        </button>
      )}

      {/* 节点类型标签 */}
      <div className="flex items-center justify-between gap-1.5 px-3 pt-2">
        <span className="text-[10px] uppercase tracking-wide" style={{ color: node.type === 'sticky' ? 'rgba(255,255,255,.55)' : theme.node.faint }}>
          {node.type === 'text' ? '文本' : node.type === 'sticky' ? '便签' : '图片'}
        </span>
        {node.type === 'image' && (
          <button
            type="button"
            title="刷新图片"
            aria-label="刷新图片"
            className="flex h-5 w-5 items-center justify-center rounded transition-colors hover:bg-[rgba(255,255,255,0.08)]"
            style={{ color: theme.node.faint }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              setImageFailed(false);
              retryCount.current = 0;
              // 有提示词时按当前配置重新生成，否则仅重新加载原图
              if (node.content?.trim()) onRegenerate();
              else setRefreshKey((key) => key + 1);
            }}
          >
            <RefreshCw size={11} />
          </button>
        )}
      </div>

      {node.type === 'image' ? (
        <div className="flex h-[calc(100%-32px)] flex-col p-2">
          <div className="relative w-full flex-1 overflow-hidden rounded-lg">
            {node.imageUrl && !generating && (
              <img
                key={refreshKey}
                src={node.imageUrl}
                alt={node.content || '画布图片'}
                className="pointer-events-none h-full w-full object-cover"
                draggable={false}
                onLoad={() => setImageLoaded(true)}
                onError={handleImageError}
              />
            )}
            {/* 生成中 / 失败遮罩 */}
            {(generating || failed || !imageLoaded || !node.imageUrl) && (
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3"
                style={{ background: theme.node.panel }}
              >
                {failed ? (
                  <span className="text-center text-[11px] leading-relaxed" style={{ color: theme.node.placeholder }}>
                    {node.error || '加载失败，点击右上角刷新重试'}
                  </span>
                ) : (
                  <>
                    <Loader2 size={18} className="animate-spin" style={{ color: theme.toolbar.activeText }} />
                    <span className="text-[11px]" style={{ color: theme.node.placeholder }}>
                      生成中...
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
          {node.content && (
            <p className="truncate px-1 pt-1.5 text-[11px]" style={{ color: theme.node.muted }}>
              {node.content}
            </p>
          )}
        </div>
      ) : editing ? (
        <textarea
          autoFocus
          data-canvas-no-zoom
          className="w-full resize-none bg-transparent px-3 pb-3 pt-1 text-[13px] leading-relaxed outline-none"
          style={{ color: theme.node.text, height: node.height - 32 }}
          value={node.content}
          placeholder="输入内容..."
          onChange={(event) => onContentChange(event.target.value)}
          onBlur={onEndEdit}
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onEndEdit();
            event.stopPropagation();
          }}
        />
      ) : (
        <p
          className="whitespace-pre-wrap break-words px-3 pb-3 pt-1 text-[13px] leading-relaxed"
          style={{ color: node.content ? theme.node.text : theme.node.placeholder, height: node.height - 32 }}
        >
          {node.content || (node.type === 'text' ? '双击编辑文字' : '双击编辑')}
        </p>
      )}
    </div>
  );
}
