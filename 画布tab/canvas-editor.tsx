'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AddText,
  AlignTextCenter,
  AlignTextLeft,
  AlignTextRight,
  Close,
  CuttingOne,
  Download,
  Down,
  EqualRatio,
  ExpandLeftAndRight,
  FolderPlus,
  GridFour,
  MagicWand,
  MessageOne,
  Picture,
  Plus,
  Robot,
  SettingTwo,
  TextBold,
  Upload,
} from '@icon-park/react';
import {
  AssetRecordType,
  createShapeId,
  Editor,
  Tldraw,
  exportAs,
  toRichText,
  type TLImageShape,
  type TLTextShape,
  type TLAssetId,
  type TLContent,
  type TLShapeId,
} from 'tldraw';
import 'tldraw/tldraw.css';
import '@icon-park/react/styles/index.css';
import './canvas-editor.css';

type SaveState = 'idle' | 'saving' | 'saved';

interface ModelOption {
  id: string;
  name: string;
  key: string;
  description?: string;
}

interface CanvasAsset {
  id: string;
  url: string;
  title: string;
  isHd: boolean;
  isFavorite: boolean;
}

type AssetTab = 'all' | 'hd' | 'favorite';
type RembgModelKey = 'birefnet-general-lite' | 'remove-bg';

interface FramePreset {
  label: string;
  detail: string;
  width: number;
  height: number;
}

const FRAME_PRESETS: FramePreset[] = [
  { label: '16:9', detail: '1920 × 1080', width: 384, height: 216 },
  { label: '4:3', detail: '1536 × 1024', width: 384, height: 256 },
  { label: '1:1', detail: '1024 × 1024', width: 320, height: 320 },
  { label: '3:4', detail: '1024 × 1536', width: 256, height: 384 },
  { label: '9:16', detail: '1080 × 1920', width: 216, height: 384 },
];

const ASPECT_RATIOS = ['21:9', '16:9', '3:2', '4:3', '1:1', '3:4', '2:3', '9:16'];
const RESOLUTIONS = ['高清 2K', '高清 1080P', '标清 720P'];
const REMBG_MODELS: Array<{ key: RembgModelKey; name: string; description: string }> = [
  { key: 'birefnet-general-lite', name: 'BiRefNet Lite', description: '默认推荐，通用抠图更稳' },
  { key: 'remove-bg', name: '高质量体验', description: '云端高质量抠图' },
];
const REMBG_MODEL_STORAGE_KEY = 'selectedRembgModelV2';
const HIGH_QUALITY_MONTHLY_LIMIT = 50;
const HIGH_QUALITY_USAGE_STORAGE_KEY = 'highQualityCutoutMonthlyUsage';

function getClosestAspectRatio(width: number, height: number) {
  if (!width || !height) return '1:1';
  const target = width / height;
  return ASPECT_RATIOS.reduce((best, ratio) => {
    const [ratioWidth, ratioHeight] = ratio.split(':').map(Number);
    const [bestWidth, bestHeight] = best.split(':').map(Number);
    const diff = Math.abs(ratioWidth / ratioHeight - target);
    const bestDiff = Math.abs(bestWidth / bestHeight - target);
    return diff < bestDiff ? ratio : best;
  }, '1:1');
}

function getCurrentUsageMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function readHighQualityUsage() {
  try {
    const currentMonth = getCurrentUsageMonth();
    const saved = JSON.parse(localStorage.getItem(HIGH_QUALITY_USAGE_STORAGE_KEY) || 'null');
    if (saved?.month === currentMonth && Number.isFinite(saved.used)) {
      return Math.max(0, Math.min(HIGH_QUALITY_MONTHLY_LIMIT, Number(saved.used)));
    }
  } catch {
    // Ignore invalid localStorage state.
  }
  return 0;
}

function writeHighQualityUsage(used: number) {
  localStorage.setItem(HIGH_QUALITY_USAGE_STORAGE_KEY, JSON.stringify({
    month: getCurrentUsageMonth(),
    used: Math.max(0, Math.min(HIGH_QUALITY_MONTHLY_LIMIT, used)),
  }));
}

export interface PortableCanvasEditorProps {
  projectId?: string;
  initialTitle?: string;
  onBack?: () => void;
  renderHeaderAction?: (insertReferenceImage: (image: string) => Promise<void>) => React.ReactNode;
}

const PROJECTS_KEY = 'canvasProjects';

function inferProjectId() {
  if (typeof window === 'undefined') return 'untitled';
  return window.location.pathname.split('/').filter(Boolean).at(-1) || 'untitled';
}

function readProjectTitle(projectId: string, fallback: string) {
  try {
    const projects = JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]');
    return projects.find((project: { id: string; title?: string }) => project.id === projectId)?.title || fallback;
  } catch {
    return fallback;
  }
}

function readCanvasProjects() {
  try {
    return JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]') as Array<{
      id: string;
      title?: string;
      thumbnail?: string;
      updatedAt?: number;
    }>;
  } catch {
    return [];
  }
}

function writeCanvasProjects(projects: Array<{ id: string; title?: string; thumbnail?: string; updatedAt?: number }>) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  window.dispatchEvent(new Event('canvasProjectSaved'));
}

function ensureCanvasProject(projectId: string, title: string) {
  try {
    const projects = readCanvasProjects();
    if (projects.some((project) => project.id === projectId)) return;
    writeCanvasProjects([{ id: projectId, title: title || '未命名项目', updatedAt: Date.now() }, ...projects]);
  } catch {
    // The canvas remains usable when browser storage is unavailable.
  }
}

function updateCanvasProject(projectId: string, title: string, thumbnail?: string) {
  try {
    const projects = readCanvasProjects();
    const index = projects.findIndex((project) => project.id === projectId);
    const nextProject = {
      id: projectId,
      title: title || '未命名项目',
      updatedAt: Date.now(),
      ...(thumbnail ? { thumbnail } : {}),
    };
    const nextProjects = [...projects];
    if (index >= 0) nextProjects[index] = { ...nextProjects[index], ...nextProject };
    else nextProjects.unshift(nextProject);
    writeCanvasProjects(nextProjects.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
  } catch {
    // The canvas remains usable when browser storage is unavailable.
  }
}

function saveProjectTitle(projectId: string, title: string) {
  try {
    const projects = readCanvasProjects();
    const index = projects.findIndex((project: { id: string }) => project.id === projectId);
    const nextProject = { id: projectId, title: title || '未命名项目', updatedAt: Date.now() };
    if (index >= 0) projects[index] = { ...projects[index], ...nextProject };
    else projects.unshift(nextProject);
    writeCanvasProjects(projects.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
  } catch {
    // The canvas remains usable when browser storage is unavailable.
  }
}

async function getImageSize(src: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth || 1024, height: image.naturalHeight || 1024 });
    image.onerror = () => resolve({ width: 1024, height: 1024 });
    image.src = src;
  });
}

function readImageFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('图片加载失败'));
    image.src = src;
  });
}

async function imageSourceToDataUrl(src: string) {
  if (src.startsWith('data:image/')) return src;
  const response = src.startsWith('blob:')
    ? await fetch(src)
    : await fetch(`/api/image-proxy?url=${encodeURIComponent(src)}`);
  if (!response.ok) throw new Error(`图片下载失败（${response.status}）`);
  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function composeImageWithAlphaMask(colorSource: string, alphaSource: string) {
  const [colorDataUrl, alphaDataUrl] = await Promise.all([
    imageSourceToDataUrl(colorSource),
    imageSourceToDataUrl(alphaSource),
  ]);
  const [colorImage, alphaImage] = await Promise.all([
    loadImageElement(colorDataUrl),
    loadImageElement(alphaDataUrl),
  ]);
  const width = colorImage.naturalWidth || colorImage.width;
  const height = colorImage.naturalHeight || colorImage.height;
  if (!width || !height) throw new Error('高清图片尺寸读取失败');

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const colorContext = colorCanvas.getContext('2d');
  if (!colorContext) throw new Error('高清图片处理失败');
  colorContext.drawImage(colorImage, 0, 0, width, height);
  const colorPixels = colorContext.getImageData(0, 0, width, height);

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = width;
  alphaCanvas.height = height;
  const alphaContext = alphaCanvas.getContext('2d');
  if (!alphaContext) throw new Error('透明通道处理失败');
  alphaContext.drawImage(alphaImage, 0, 0, width, height);
  const alphaPixels = alphaContext.getImageData(0, 0, width, height);

  const output = colorPixels.data;
  const mask = alphaPixels.data;
  const getOffset = (x: number, y: number) => (y * width + x) * 4;
  const findNearbySolidColor = (x: number, y: number) => {
    for (let radius = 1; radius <= 4; radius += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      let count = 0;
      for (let ny = Math.max(0, y - radius); ny <= Math.min(height - 1, y + radius); ny += 1) {
        for (let nx = Math.max(0, x - radius); nx <= Math.min(width - 1, x + radius); nx += 1) {
          const offset = getOffset(nx, ny);
          if (mask[offset + 3] < 220) continue;
          red += output[offset];
          green += output[offset + 1];
          blue += output[offset + 2];
          count += 1;
        }
      }
      if (count) return [Math.round(red / count), Math.round(green / count), Math.round(blue / count)] as const;
    }
    return null;
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = getOffset(x, y);
      const alpha = mask[index + 3];
      output[index + 3] = alpha < 10 ? 0 : alpha;

      if (alpha <= 10 || alpha >= 245) continue;
      const isBrightFringe = output[index] > 215 && output[index + 1] > 215 && output[index + 2] > 215;
      if (!isBrightFringe) continue;
      const solidColor = findNearbySolidColor(x, y);
      if (!solidColor) continue;
      output[index] = solidColor[0];
      output[index + 1] = solidColor[1];
      output[index + 2] = solidColor[2];
    }
  }
  colorContext.putImageData(colorPixels, 0, 0);
  return colorCanvas.toDataURL('image/png');
}

async function normalizeImageSourceForRembg(src: string) {
  if (!src || src.startsWith('data:image/')) return src;
  try {
    const response = await fetch(src);
    if (!response.ok) return src;
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return src;
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return target.isContentEditable || tagName === 'input' || tagName === 'textarea' || tagName === 'select';
}

async function insertImage(
  editor: Editor,
  src: string,
  offset: number,
  displaySize?: { w: number; h: number },
  source = 'ai-generation',
) {
  const { width, height } = await getImageSize(src);
  const maxSide = 560;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.round(displaySize?.w || width * scale);
  const h = Math.round(displaySize?.h || height * scale);
  const assetId = AssetRecordType.createId() as TLAssetId;
  const shapeId = createShapeId();
  const center = editor.getViewportPageBounds().center;

  editor.createAssets([
    AssetRecordType.create({
      id: assetId,
      type: 'image',
      props: {
        src,
        w: width,
        h: height,
        mimeType: 'image/png',
        name: `${source === 'mastergo' ? 'mastergo' : 'generated'}-${Date.now()}.png`,
        isAnimated: false,
      },
    }),
  ]);

  editor.createShape({
    id: shapeId,
    type: 'image',
    x: center.x - w / 2 + offset,
    y: center.y - h / 2 + offset,
    props: { assetId, w, h },
    meta: { source, createdAt: Date.now() },
  });
  editor.select(shapeId);
  (editor as Editor & { bringToFront?: (ids: TLShapeId[]) => void }).bringToFront?.([shapeId]);
}

async function localizeExternalImageAssets(editor: Editor) {
  const imageShapes = (Array.from(editor.getCurrentPageShapeIds()) as TLShapeId[])
    .map((id) => editor.getShape<TLImageShape>(id))
    .filter((shape): shape is TLImageShape => Boolean(shape && shape.type === 'image' && shape.props.assetId));

  const seen = new Set<TLAssetId>();
  for (const shape of imageShapes) {
    const assetId = shape.props.assetId;
    if (!assetId || seen.has(assetId)) continue;
    seen.add(assetId);
    const asset = editor.getAsset(assetId);
    if (asset?.type !== 'image' || !asset.props.src || asset.props.src.startsWith('data:image/')) continue;
    try {
      const resolvedSrc = await editor.resolveAssetUrl(assetId, {
        screenScale: 1,
        shouldResolveToOriginal: true,
        dpr: 1,
      }).catch(() => null);
      const src = await imageSourceToDataUrl(resolvedSrc || asset.props.src);
      editor.updateAssets([{ ...asset, props: { ...asset.props, src } }]);
    } catch (error) {
      console.warn('[canvas] localize image asset failed', error);
    }
  }
}

export default function PortableCanvasEditor({
  projectId: suppliedProjectId,
  initialTitle = '未命名项目',
  onBack,
  renderHeaderAction,
}: PortableCanvasEditorProps) {
  const projectId = useMemo(() => suppliedProjectId || inferProjectId(), [suppliedProjectId]);
  const persistenceKey = `pocket-painter-canvas-${projectId}`;
  const editorRef = useRef<Editor | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const projectTouchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canvasClipboardRef = useRef<TLContent | null>(null);
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [zoom, setZoom] = useState(100);
  const [activeTool, setActiveTool] = useState('select');
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [imageModels, setImageModels] = useState<ModelOption[]>([]);
  const [selectedModelKey, setSelectedModelKey] = useState('');
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [ratioMenuOpen, setRatioMenuOpen] = useState(false);
  const [selectedRatio, setSelectedRatio] = useState('1:1');
  const [selectedCount, setSelectedCount] = useState(2);
  const [selectedResolution, setSelectedResolution] = useState('高清 2K');
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [assetTab, setAssetTab] = useState<AssetTab>('all');
  const [canvasAssets, setCanvasAssets] = useState<CanvasAsset[]>([]);
  const [selectedAssetIds, setSelectedAssetIds] = useState<Set<string>>(new Set());
  const [frameMenuOpen, setFrameMenuOpen] = useState(false);
  const [selectedFrame, setSelectedFrame] = useState<FramePreset | null>(null);
  const [frameShapeId, setFrameShapeId] = useState<ReturnType<typeof createShapeId> | null>(null);
  const [textToolbarOpen, setTextToolbarOpen] = useState(false);
  const [textShapeId, setTextShapeId] = useState<ReturnType<typeof createShapeId> | null>(null);
  const [textSize, setTextSize] = useState(32);
  const [textAlign, setTextAlign] = useState<'start' | 'middle' | 'end'>('start');
  const [imageShapeId, setImageShapeId] = useState<ReturnType<typeof createShapeId> | null>(null);
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [expandMode, setExpandMode] = useState(false);
  const [expandImageUrl, setExpandImageUrl] = useState('');
  const [expandPrompt, setExpandPrompt] = useState('');
  const [expandScale, setExpandScale] = useState('1.5x');
  const [expandRatio, setExpandRatio] = useState('原比例');
  const [isExpanding, setIsExpanding] = useState(false);
  const [isEnhancingImage, setIsEnhancingImage] = useState(false);
  const [isRemovingBackground, setIsRemovingBackground] = useState(false);
  const [selectedRembgModel, setSelectedRembgModel] = useState<RembgModelKey>('birefnet-general-lite');
  const [highQualityUsedCount, setHighQualityUsedCount] = useState(0);
  const [rembgModelMenuOpen, setRembgModelMenuOpen] = useState(false);
  const [overlayTick, setOverlayTick] = useState(0);

  const selectedModel = imageModels.find((model) => model.key === selectedModelKey);

  useEffect(() => {
    const nextTitle = readProjectTitle(projectId, initialTitle);
    setTitle(nextTitle);
    ensureCanvasProject(projectId, nextTitle);
  }, [initialTitle, projectId]);

  useEffect(() => {
    let cancelled = false;
    const loadModels = async () => {
      try {
        const response = await fetch('/api/models?category=image');
        const result = await response.json();
        if (!response.ok || cancelled) return;
        const models: ModelOption[] = Array.isArray(result.data) ? result.data : [];
        setImageModels(models);
        const savedKey = localStorage.getItem('selectedModelKey');
        const initialModel = models.find((model) => model.key === savedKey) || models[0];
        if (initialModel) setSelectedModelKey(initialModel.key);
      } catch {
        // Model selection remains available once the host API is connected.
      }
    };
    void loadModels();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const savedRatio = localStorage.getItem('selectedRatio');
    const savedResolution = localStorage.getItem('selectedResolution');
    const savedRembgModel = localStorage.getItem(REMBG_MODEL_STORAGE_KEY);
    if (savedRatio && ASPECT_RATIOS.includes(savedRatio)) setSelectedRatio(savedRatio);
    if (savedResolution && RESOLUTIONS.includes(savedResolution)) setSelectedResolution(savedResolution);
    if (
      savedRembgModel === 'birefnet-general-lite' ||
      savedRembgModel === 'remove-bg'
    ) {
      setSelectedRembgModel(savedRembgModel);
    }
    setHighQualityUsedCount(readHighQualityUsage());
  }, []);

  useEffect(() => () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    if (projectTouchTimerRef.current) clearTimeout(projectTouchTimerRef.current);
  }, []);

  const createProjectThumbnail = useCallback(async (editor: Editor) => {
    await localizeExternalImageAssets(editor);

    const imageShapes = (Array.from(editor.getCurrentPageShapeIds()) as TLShapeId[])
      .map((id) => editor.getShape<TLImageShape>(id))
      .filter((shape): shape is TLImageShape => Boolean(shape && shape.type === 'image' && shape.props.assetId));
    for (const shape of imageShapes) {
      const asset = shape.props.assetId ? editor.getAsset(shape.props.assetId) : null;
      if (asset?.type === 'image' && asset.props.src?.startsWith('data:image/')) {
        return asset.props.src;
      }
    }

    return '';
  }, []);

  useEffect(() => {
    const handleCopy = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const editor = editorRef.current;
      const selectedIds = editor?.getSelectedShapeIds() || [];
      if (!editor || selectedIds.length === 0) return;

      const content = editor.getContentFromCurrentPage(selectedIds);
      if (!content) return;
      canvasClipboardRef.current = content;
      event.clipboardData?.setData('application/vnd.pocket-painter.canvas+json', JSON.stringify(content));
      event.clipboardData?.setData('text/plain', '口袋画匠画布内容');
      event.preventDefault();
    };

    const handlePaste = async (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const editor = editorRef.current;
      if (!editor) return;

      const imageFiles = Array.from(event.clipboardData?.files || []).filter((file) => file.type.startsWith('image/'));
      if (imageFiles.length > 0) {
        event.preventDefault();
        event.stopPropagation();
        const sources = await Promise.all(imageFiles.map(readImageFileAsDataUrl));
        await Promise.all(sources.map((src, index) => insertImage(editor, src, index * 42)));
        window.setTimeout(() => {
          const currentEditor = editorRef.current;
          if (!currentEditor) return;
          void createProjectThumbnail(currentEditor).then((thumbnail) => {
            updateCanvasProject(projectId, title.trim() || '未命名项目', thumbnail);
          }).catch(() => {
            updateCanvasProject(projectId, title.trim() || '未命名项目');
          });
        }, 500);
        return;
      }

      const serializedContent = event.clipboardData?.getData('application/vnd.pocket-painter.canvas+json');
      let clipboardContent = canvasClipboardRef.current;
      if (serializedContent) {
        try {
          clipboardContent = JSON.parse(serializedContent) as TLContent;
        } catch {
          clipboardContent = canvasClipboardRef.current;
        }
      }
      if (!clipboardContent) return;

      event.preventDefault();
      event.stopPropagation();
      editor.putContentOntoCurrentPage(clipboardContent, {
        point: editor.getViewportPageBounds().center,
        select: true,
      });
      window.setTimeout(() => {
        const currentEditor = editorRef.current;
        if (!currentEditor) return;
        void createProjectThumbnail(currentEditor).then((thumbnail) => {
          updateCanvasProject(projectId, title.trim() || '未命名项目', thumbnail);
        }).catch(() => {
          updateCanvasProject(projectId, title.trim() || '未命名项目');
        });
      }, 500);
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste, true);
    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste, true);
    };
  }, [createProjectThumbnail, projectId, title]);

  const scheduleTitleSave = useCallback((nextTitle: string) => {
    setTitle(nextTitle);
    setSaveState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveProjectTitle(projectId, nextTitle.trim() || '未命名项目');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 1600);
    }, 600);
  }, [projectId]);

  const handleMount = useCallback((editor: Editor) => {
    editorRef.current = editor;
    editor.user.updateUserPreferences({ colorScheme: 'dark', locale: 'zh-cn' });
    setZoom(Math.round(editor.getZoomLevel() * 100));
    window.setTimeout(() => {
      void createProjectThumbnail(editor).then((thumbnail) => {
        updateCanvasProject(projectId, title.trim() || '未命名项目', thumbnail);
      }).catch(() => {
        updateCanvasProject(projectId, title.trim() || '未命名项目');
      });
    }, 800);
    editor.store.listen(() => {
      setOverlayTick((tick) => tick + 1);
      const selectedShape = editor.getOnlySelectedShape();
      setImageShapeId(selectedShape?.type === 'image' ? selectedShape.id : null);
    }, { scope: 'all' });
  }, [createProjectThumbnail, projectId, title]);

  const markProjectEdited = useCallback(() => {
    if (projectTouchTimerRef.current) clearTimeout(projectTouchTimerRef.current);
    projectTouchTimerRef.current = setTimeout(async () => {
      const editor = editorRef.current;
      const thumbnail = editor ? await createProjectThumbnail(editor).catch(() => '') : '';
      updateCanvasProject(projectId, title.trim() || '未命名项目', thumbnail);
    }, 500);
  }, [createProjectThumbnail, projectId, title]);

  const setCanvasTool = useCallback((toolId: string) => {
    editorRef.current?.setCurrentTool(toolId);
    setActiveTool(toolId);
  }, []);

  const loadCanvasAssets = useCallback(() => {
    const assets = new Map<string, CanvasAsset>();
    try {
      const favorites: Array<{ url?: string; title?: string }> = JSON.parse(localStorage.getItem('favorites') || '[]');
      favorites.forEach((favorite, index) => {
        if (!favorite.url) return;
        assets.set(favorite.url, {
          id: `favorite-${index}-${favorite.url}`,
          url: favorite.url,
          title: favorite.title || '收藏图片',
          isHd: true,
          isFavorite: true,
        });
      });

      const conversations: Array<{
        id?: string;
        title?: string;
        messages?: Array<{ id?: string; role?: string; images?: string[] }>;
      }> = JSON.parse(localStorage.getItem('conversations') || '[]');
      conversations.forEach((conversation, conversationIndex) => {
        conversation.messages?.forEach((message, messageIndex) => {
          if (message.role !== 'assistant') return;
          message.images?.forEach((url, imageIndex) => {
            const existing = assets.get(url);
            assets.set(url, {
              id: existing?.id || `${conversation.id || conversationIndex}-${message.id || messageIndex}-${imageIndex}`,
              url,
              title: conversation.title || '生成图片',
              isHd: true,
              isFavorite: existing?.isFavorite || false,
            });
          });
        });
      });
    } catch {
      // Keep the modal usable with an empty state if local data is malformed.
    }
    setCanvasAssets(Array.from(assets.values()));
    setSelectedAssetIds(new Set());
  }, []);

  const openAssetModal = useCallback(() => {
    loadCanvasAssets();
    setAssetTab('all');
    setAssetModalOpen(true);
  }, [loadCanvasAssets]);

  const handleLocalUpload = useCallback(async (files: FileList | null) => {
    const editor = editorRef.current;
    if (!editor || !files?.length) return;
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));
    const sources = await Promise.all(imageFiles.map(readImageFileAsDataUrl));
    await Promise.all(sources.map((src, index) => insertImage(editor, src, index * 42)));
    editor.selectAll();
    editor.zoomToSelection({ animation: { duration: 220 } });
    if (fileInputRef.current) fileInputRef.current.value = '';
    markProjectEdited();
  }, [markProjectEdited]);

  const addFrame = useCallback((preset: FramePreset) => {
    const editor = editorRef.current;
    if (!editor) return;
    const id = createShapeId();
    const center = editor.getViewportPageBounds().center;
    editor.createShape({
      id,
      type: 'frame',
      x: center.x - preset.width / 2,
      y: center.y - preset.height / 2,
      props: { w: preset.width, h: preset.height, name: '画板1' },
    });
    editor.select(id);
    setActiveTool('frame');
    setSelectedFrame(preset);
    setFrameShapeId(id);
    setFrameMenuOpen(false);
    setTextToolbarOpen(false);
    markProjectEdited();
  }, [markProjectEdited]);

  const addText = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const id = createShapeId();
    const center = editor.getViewportPageBounds().center;
    editor.createShape({
      id,
      type: 'text',
      x: center.x - 230,
      y: center.y - 28,
      props: {
        richText: toRichText('在此输入文本'),
        textAlign: 'start',
        size: 'xl',
        font: 'sans',
        w: 460,
        autoSize: false,
        scale: 0.84,
      },
    });
    editor.select(id);
    editor.setCurrentTool('select');
    editor.setEditingShape(id);
    setTextShapeId(id);
    setTextSize(32);
    setTextAlign('start');
    setActiveTool('text');
    setTextToolbarOpen(true);
    setFrameMenuOpen(false);
    setSelectedFrame(null);
    markProjectEdited();
  }, [markProjectEdited]);

  const updateTextStyle = useCallback((nextAlign: 'start' | 'middle' | 'end') => {
    const editor = editorRef.current;
    if (!editor || !textShapeId) return;
    editor.updateShape<TLTextShape>({ id: textShapeId, type: 'text', props: { textAlign: nextAlign } });
    setTextAlign(nextAlign);
  }, [textShapeId]);

  const updateTextSize = useCallback((size: number) => {
    const editor = editorRef.current;
    if (!editor || !textShapeId) return;
    editor.updateShape<TLTextShape>({ id: textShapeId, type: 'text', props: { scale: Math.max(0.35, size / 38) } });
    setTextSize(size);
  }, [textShapeId]);

  const getSelectedImageAsDataUrl = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor || !imageShapeId) return '';
    const shape = editor.getShape<TLImageShape>(imageShapeId);
    if (!shape?.props.assetId) return '';
    const asset = editor.getAsset(shape.props.assetId);
    if (asset?.type !== 'image' || !asset.props.src) return '';
    try {
      return await imageSourceToDataUrl(asset.props.src);
    } catch {
      return asset.props.src;
    }
  }, [imageShapeId]);

  const addImageToComposer = useCallback(() => {
    void getSelectedImageAsDataUrl().then((src) => {
      if (!src) return;
      setReferenceImageUrl(src);
    });
    setComposerExpanded(true);
  }, [getSelectedImageAsDataUrl]);

  const getSelectedImageSource = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || !imageShapeId) return '';
    const shape = editor.getShape<TLImageShape>(imageShapeId);
    if (!shape?.props.assetId) return '';
    const asset = editor.getAsset(shape.props.assetId);
    return asset?.type === 'image' ? asset.props.src || '' : '';
  }, [imageShapeId]);

  const getSelectedImageForRembg = getSelectedImageAsDataUrl;

  const openExpandMode = useCallback(() => {
    void getSelectedImageAsDataUrl().then((src) => {
      if (!src) return;
      setExpandImageUrl(src);
    });
    setExpandPrompt('');
    setExpandScale('1.5x');
    setExpandRatio('原比例');
    setGenerationError('');
    setExpandMode(true);
  }, [getSelectedImageAsDataUrl]);

  const highQualityRemainingCount = Math.max(0, HIGH_QUALITY_MONTHLY_LIMIT - highQualityUsedCount);

  const removeBackgroundToDataUrl = useCallback(async (
    image: string,
    fallbackError: string,
    modelOverride?: RembgModelKey,
  ) => {
    const normalizedImage = await normalizeImageSourceForRembg(image);
    const targetModel = modelOverride || selectedRembgModel;
    if (targetModel === 'remove-bg' && highQualityUsedCount >= HIGH_QUALITY_MONTHLY_LIMIT) {
      throw new Error('本月体验次数已用完');
    }
    const response = await fetch('/api/rembg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: normalizedImage, model: targetModel }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || fallbackError);
    }
    const provider = response.headers.get('x-rembg-provider');
    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (provider === 'remove-bg') {
          setHighQualityUsedCount((count) => {
            const nextCount = Math.min(HIGH_QUALITY_MONTHLY_LIMIT, count + 1);
            writeHighQualityUsage(nextCount);
            return nextCount;
          });
        }
        resolve(String(reader.result));
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }, [highQualityUsedCount, selectedRembgModel]);

  const runEnhanceImage = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor || !imageShapeId || isEnhancingImage) return;
    const imageShape = editor.getShape<TLImageShape>(imageShapeId);
    const displaySize = imageShape ? { w: imageShape.props.w, h: imageShape.props.h } : undefined;
    const enhanceRatio = displaySize ? getClosestAspectRatio(displaySize.w, displaySize.h) : selectedRatio;

    setIsEnhancingImage(true);
    setGenerationError('');
    try {
      const referenceImageUrl = await getSelectedImageAsDataUrl();
      if (!referenceImageUrl) throw new Error('图片读取失败，请重新上传图片后再试');
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: '对参考图片进行高清修复和细节增强，提升清晰度、锐度、纹理细节和整体质感，去除压缩噪点和模糊感。保持原图主体、构图、颜色、比例和风格不变，不要新增无关元素。',
          count: 1,
          model: selectedModelKey || undefined,
          ratio: enhanceRatio,
          resolution: '高清 2K',
          referenceImageUrl,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '高清处理失败');
      const src = Array.isArray(result.images) ? result.images[0] : '';
      if (!src) throw new Error('没有返回高清结果');
      const transparentPng = await composeImageWithAlphaMask(src, referenceImageUrl);
      await insertImage(editor, transparentPng, 36, displaySize);
      markProjectEdited();
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : '高清处理失败，请重试');
    } finally {
      setIsEnhancingImage(false);
    }
  }, [getSelectedImageAsDataUrl, imageShapeId, isEnhancingImage, markProjectEdited, selectedModelKey, selectedRatio]);

  const runRembg = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor || !imageShapeId || isRemovingBackground) return;
    const imageShape = editor.getShape<TLImageShape>(imageShapeId);
    const displaySize = imageShape ? { w: imageShape.props.w, h: imageShape.props.h } : undefined;

    setIsRemovingBackground(true);
    setGenerationError('');
    try {
      const image = await getSelectedImageForRembg();
      if (!image) throw new Error('图片读取失败，请重新上传图片后再试');
      const transparentPng = await removeBackgroundToDataUrl(image, '一键抠图失败');
      await insertImage(editor, transparentPng, 36, displaySize);
      markProjectEdited();
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : '一键抠图失败，请重试');
    } finally {
      setIsRemovingBackground(false);
    }
  }, [getSelectedImageForRembg, imageShapeId, isRemovingBackground, markProjectEdited, removeBackgroundToDataUrl]);

  const runExpandImage = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor || !expandImageUrl || isExpanding) return;
    setIsExpanding(true);
    try {
      const ratio = expandRatio === '原比例' ? selectedRatio : expandRatio;
      const promptText = expandPrompt.trim() || '自然延展图片四周内容，保持主体、画面风格、光影和细节一致';
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `${promptText}，扩展倍数 ${expandScale}`,
          count: 1,
          ratio,
          resolution: selectedResolution,
          referenceImageUrl: expandImageUrl,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '扩图失败');
      const src = Array.isArray(result.images) ? result.images[0] : '';
      if (!src) throw new Error('没有返回扩图结果');
      await insertImage(editor, src, 36);
      setExpandMode(false);
      markProjectEdited();
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : '扩图失败，请重试');
    } finally {
      setIsExpanding(false);
    }
  }, [expandImageUrl, expandPrompt, expandRatio, expandScale, isExpanding, markProjectEdited, selectedRatio, selectedResolution]);

  const importSelectedAssets = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor || !selectedAssetIds.size) return;
    const selected = canvasAssets.filter((asset) => selectedAssetIds.has(asset.id));
    await Promise.all(selected.map((asset, index) => insertImage(editor, asset.url, index * 48)));
    editor.selectAll();
    editor.zoomToSelection({ animation: { duration: 240 } });
    setAssetModalOpen(false);
    setSelectedAssetIds(new Set());
    markProjectEdited();
  }, [canvasAssets, markProjectEdited, selectedAssetIds]);

  const visibleAssets = canvasAssets.filter((asset) => {
    if (assetTab === 'favorite') return asset.isFavorite;
    if (assetTab === 'hd') return asset.isHd;
    return true;
  });

  const frameOverlayPosition = useMemo(() => {
    const editor = editorRef.current;
    if (!editor || !frameShapeId) return null;
    const bounds = editor.getShapePageBounds(frameShapeId);
    if (!bounds) return null;
    const point = editor.pageToViewport({ x: bounds.center.x, y: bounds.minY });
    return { left: point.x, top: Math.max(70, point.y - 72) };
  }, [frameShapeId, overlayTick]);

  const textToolbarPosition = useMemo(() => {
    const editor = editorRef.current;
    if (!editor || !textShapeId) return null;
    const bounds = editor.getShapePageBounds(textShapeId);
    if (!bounds) return null;
    const point = editor.pageToViewport({ x: bounds.center.x, y: bounds.minY });
    return {
      left: Math.min(window.innerWidth - 330, Math.max(330, point.x)),
      top: Math.max(70, point.y - 82),
    };
  }, [overlayTick, textShapeId]);

  const imageToolbarPosition = useMemo(() => {
    const editor = editorRef.current;
    if (!editor || !imageShapeId) return null;
    const bounds = editor.getShapePageBounds(imageShapeId);
    if (!bounds) return null;
    const point = editor.pageToViewport({ x: bounds.center.x, y: bounds.minY });
    return {
      left: Math.min(window.innerWidth - 430, Math.max(430, point.x)),
      top: Math.max(70, point.y - 76),
      labelLeft: editor.pageToViewport({ x: bounds.minX, y: bounds.minY }).x,
      labelTop: Math.max(64, point.y - 30),
    };
  }, [imageShapeId, overlayTick]);

  const expandCanvasPosition = useMemo(() => {
    const editor = editorRef.current;
    if (!editor || !imageShapeId) return null;
    const bounds = editor.getShapePageBounds(imageShapeId);
    if (!bounds) return null;
    const min = editor.pageToViewport({ x: bounds.minX, y: bounds.minY });
    const max = editor.pageToViewport({ x: bounds.maxX, y: bounds.maxY });
    const width = max.x - min.x;
    const height = max.y - min.y;
    const scale = Number.parseFloat(expandScale) || 1.5;
    return {
      left: min.x - (width * (scale - 1)) / 2,
      top: min.y - (height * (scale - 1)) / 2,
      width: width * scale,
      height: height * scale,
      insetX: (width * (scale - 1)) / 2,
      insetY: (height * (scale - 1)) / 2,
      imageWidth: width,
      imageHeight: height,
    };
  }, [expandScale, imageShapeId, overlayTick]);


  const refreshZoom = useCallback(() => {
    window.setTimeout(() => {
      const editor = editorRef.current;
      if (editor) setZoom(Math.round(editor.getZoomLevel() * 100));
    }, 150);
  }, []);

  const handleGenerate = useCallback(async () => {
    const text = prompt.trim();
    const editor = editorRef.current;
    if (!text || !editor || isGenerating) return;

    setIsGenerating(true);
    setGenerationError('');
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          count: selectedCount,
          model: selectedModelKey || undefined,
          ratio: selectedRatio,
          resolution: selectedResolution,
          referenceImageUrl: referenceImageUrl || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '生成失败');
      const images: string[] = Array.isArray(result.images) ? result.images : [];
      if (!images.length) throw new Error('没有返回可用图片');
      await Promise.all(images.map((src, index) => insertImage(editor, src, index * 48)));
      editor.selectAll();
      editor.zoomToSelection({ animation: { duration: 260 } });
      setPrompt('');
      markProjectEdited();
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : '生成失败，请重试');
    } finally {
      setIsGenerating(false);
    }
  }, [isGenerating, markProjectEdited, prompt, referenceImageUrl, selectedCount, selectedModelKey, selectedRatio, selectedResolution]);

  const exportSelection = useCallback(async () => {
    const editor = editorRef.current;
    if (!editor) return;
    const selectedIds = editor.getSelectedShapeIds();
    const ids = selectedIds.length ? selectedIds : Array.from(editor.getCurrentPageShapeIds());
    if (!ids.length) return;
    await exportAs(editor, ids, {
      format: 'png',
      name: title || '口袋画匠画布',
      background: false,
      scale: 1,
    });
  }, [title]);

  const goBack = () => {
    if (onBack) onBack();
    else if (typeof window !== 'undefined') window.history.back();
  };

  const handleCanvasBackgroundPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    const target = event.target as Element;
    if (!target.closest('.portable-canvas-stage')) return;
    setFrameMenuOpen(false);
    setSelectedFrame(null);
    setTextToolbarOpen(false);
    setModelMenuOpen(false);
    setSettingsMenuOpen(false);
    setRatioMenuOpen(false);
    setRembgModelMenuOpen(false);
    setExpandMode(false);
  };

  return (
    <main className="portable-canvas-shell" onPointerDown={handleCanvasBackgroundPointerDown}>
      <div className="portable-canvas-stage">
        <Tldraw
          persistenceKey={persistenceKey}
          onMount={handleMount}
          hideUi
          colorScheme="dark"
          options={{ maxPages: 1 }}
        />
      </div>

      <header className="portable-canvas-header">
        <div className="portable-canvas-header__side">
          <button className="portable-icon-button" onClick={goBack} aria-label="返回">
            <span aria-hidden>←</span>
          </button>
          <input
            className="portable-title-input"
            value={title}
            onChange={(event) => scheduleTitleSave(event.target.value)}
            aria-label="画布名称"
          />
          {saveState !== 'idle' && (
            <span className="portable-save-state">{saveState === 'saving' ? '保存中…' : '已保存'}</span>
          )}
        </div>
        <div className="portable-canvas-header__side">
          {renderHeaderAction?.(async image => {
            const editor = editorRef.current;
            if (!editor) throw new Error('画布正在加载，请稍后重试');
            await insertImage(editor, image, 0, undefined, 'mastergo');
            markProjectEdited();
          })}
          <button className="portable-secondary-button" onClick={() => editorRef.current?.undo()}>撤销</button>
          <button className="portable-secondary-button" onClick={() => editorRef.current?.redo()}>重做</button>
          <button className="portable-primary-button" onClick={exportSelection}>导出 PNG</button>
        </div>
      </header>

      <nav className="portable-tool-rail" aria-label="画布工具">
        <button onClick={() => fileInputRef.current?.click()} title="本地上传" aria-label="本地上传">
          <Upload theme="outline" size="21" fill="currentColor" strokeWidth={3} />
        </button>
        <button onClick={openAssetModal} title="导入资产" aria-label="导入资产">
          <FolderPlus theme="outline" size="21" fill="currentColor" strokeWidth={3} />
        </button>
        <button className={activeTool === 'frame' || frameMenuOpen ? 'is-active' : ''} onClick={() => { setFrameMenuOpen((open) => !open); setTextToolbarOpen(false); }} title="添加画板" aria-label="添加画板">
          <GridFour theme="outline" size="21" fill="currentColor" strokeWidth={3} />
        </button>
        <button className={activeTool === 'text' ? 'is-active' : ''} onClick={addText} title="输入文字" aria-label="输入文字">
          <AddText theme="outline" size="21" fill="currentColor" strokeWidth={3} />
        </button>
        <input
          ref={fileInputRef}
          className="portable-file-input"
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => void handleLocalUpload(event.target.files)}
        />
      </nav>

      {frameMenuOpen && (
        <aside className="portable-frame-menu" aria-label="选择画板尺寸">
          <button className="portable-frame-auto" onClick={() => addFrame(FRAME_PRESETS[0])}>
            <GridFour className="portable-layout-icon" theme="outline" size="20" fill="currentColor" /><strong>自动布局</strong>
          </button>
          <div className="portable-frame-divider" />
          <button className="portable-frame-free" onClick={() => addFrame({ label: '自由比例', detail: '', width: 720, height: 520 })}>
            <span className="portable-frame-outline" /><strong>自由比例</strong>
          </button>
          {FRAME_PRESETS.map((preset) => (
            <button key={preset.label} onClick={() => addFrame(preset)}>
              <span className={`portable-frame-shape portable-frame-shape--${preset.label.replace(':', '-')}`} />
              <strong>{preset.label}</strong><em>{preset.detail}</em>
            </button>
          ))}
          <div className="portable-frame-divider" />
          <button className="portable-frame-custom" onClick={() => addFrame({ label: '自定义', detail: '1200 × 800', width: 720, height: 480 })}>
            <Plus theme="outline" size="22" fill="currentColor" /><strong>新增预设尺寸</strong>
          </button>
        </aside>
      )}

      {selectedFrame && !frameMenuOpen && (
        <div className="portable-frame-size-popover" style={frameOverlayPosition || undefined}>
          <button onClick={() => setFrameMenuOpen(true)}>
            <EqualRatio size="20" fill="currentColor" />
            <strong>{selectedFrame.label}</strong>
            <b><GridFour size="20" fill="currentColor" /></b>
          </button>
        </div>
      )}

      {textToolbarOpen && (
        <div className="portable-text-toolbar" style={textToolbarPosition || undefined} aria-label="文字格式工具栏">
          <button className="portable-add-chat"><MessageOne theme="outline" size="18" fill="currentColor" /> <span>添加到对话</span></button>
          <div className="portable-toolbar-divider" />
          <label>
            <input type="number" min="12" max="200" value={textSize} onChange={(event) => updateTextSize(Number(event.target.value) || 12)} aria-label="字号" />
            <span>⌄</span>
          </label>
          {(['start', 'middle', 'end'] as const).map((align) => (
            <button key={align} className={textAlign === align ? 'is-active' : ''} onClick={() => updateTextStyle(align)} aria-label={`${align} 对齐`}>
              {align === 'start' ? <AlignTextLeft size="18" fill="currentColor" /> : align === 'middle' ? <AlignTextCenter size="18" fill="currentColor" /> : <AlignTextRight size="18" fill="currentColor" />}
            </button>
          ))}
          <button className="portable-text-bold" aria-label="加粗"><TextBold size="20" fill="currentColor" /></button>
          <div className="portable-toolbar-divider" />
          <button onClick={exportSelection} aria-label="下载文字"><Download size="20" fill="currentColor" /></button>
          <button className="portable-text-close" onClick={() => setTextToolbarOpen(false)} aria-label="关闭文字工具栏"><Close size="17" fill="currentColor" /></button>
        </div>
      )}

      {imageShapeId && imageToolbarPosition && !expandMode && (
        <>
          <div
            className="portable-image-toolbar"
            style={{ left: imageToolbarPosition.left, top: imageToolbarPosition.top }}
            aria-label="图片操作工具栏"
          >
            <button onClick={addImageToComposer}><MessageOne size="18" fill="currentColor" />添加到对话</button>
            <div className="portable-toolbar-divider" />
            <button onClick={openExpandMode}><ExpandLeftAndRight size="18" fill="currentColor" />扩图</button>
            <button
              className="portable-enhance-entry"
              onClick={() => void runEnhanceImage()}
              disabled={isEnhancingImage}
              aria-label={isEnhancingImage ? '正在高清处理' : '高清'}
            >
              <span className="portable-toolbar-icon"><MagicWand size="17" fill="currentColor" /></span>
              {isEnhancingImage ? '处理中…' : '高清'}
            </button>
            <button
              className="portable-rembg-entry"
              onClick={() => void runRembg()}
              disabled={isRemovingBackground}
              aria-label={isRemovingBackground ? '正在一键抠图' : '一键抠图'}
            >
              <span className="portable-toolbar-icon"><CuttingOne size="17" fill="currentColor" /></span>
              {isRemovingBackground ? '处理中…' : '一键抠图'}
            </button>
            <div className="portable-rembg-model">
              <button
                className="portable-rembg-model-trigger"
                onClick={() => setRembgModelMenuOpen((open) => !open)}
                aria-label="选择抠图模型"
              >
                {REMBG_MODELS.find((model) => model.key === selectedRembgModel)?.name || 'BiRefNet Lite'}
                <Down size="13" fill="currentColor" />
              </button>
              {rembgModelMenuOpen && (
                <div className="portable-rembg-model-menu">
                  {REMBG_MODELS.map((model) => (
                    <button
                      key={model.key}
                      className={model.key === selectedRembgModel ? 'is-selected' : ''}
                      onClick={() => {
                        setSelectedRembgModel(model.key);
                        localStorage.setItem(REMBG_MODEL_STORAGE_KEY, model.key);
                        setRembgModelMenuOpen(false);
                      }}
                    >
                      <span>{model.name}</span>
                      <small>
                        {model.key === 'remove-bg'
                          ? highQualityRemainingCount > 0
                            ? `${model.description} · 剩余 ${highQualityRemainingCount} 次`
                            : '本月体验次数已用完'
                          : model.description}
                      </small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="portable-toolbar-divider" />
            <button aria-label="下载图片"><Download size="19" fill="currentColor" /></button>
          </div>
          <div
            className="portable-image-label"
            style={{ left: imageToolbarPosition.labelLeft, top: imageToolbarPosition.labelTop }}
          >
            <Picture size="16" fill="currentColor" /> 图片
          </div>
        </>
      )}

      {expandMode && expandCanvasPosition && (
        <>
          <div
            className="portable-expand-canvas"
            style={{
              left: expandCanvasPosition.left,
              top: expandCanvasPosition.top,
              width: expandCanvasPosition.width,
              height: expandCanvasPosition.height,
            }}
          >
            <div
              className="portable-expand-hole"
              style={{
                left: expandCanvasPosition.insetX,
                top: expandCanvasPosition.insetY,
                width: expandCanvasPosition.imageWidth,
                height: expandCanvasPosition.imageHeight,
                backgroundImage: `url(${expandImageUrl})`,
              }}
            />
            <i className="is-top" /><i className="is-right" /><i className="is-bottom" /><i className="is-left" />
          </div>
          <section
            className="portable-expand-controls"
            style={{
              left: expandCanvasPosition.left + expandCanvasPosition.width / 2,
              top: expandCanvasPosition.top + expandCanvasPosition.height + 20,
            }}
            aria-label="扩图设置"
          >
            <div className="portable-expand-prompt">
              <input value={expandPrompt} onChange={(event) => setExpandPrompt(event.target.value)} placeholder="描述你想如何修改图片" />
              <button disabled={isExpanding} onClick={() => void runExpandImage()} aria-label="开始扩图">{isExpanding ? '…' : '↑'}</button>
            </div>
            {generationError && <span className="portable-expand-error">{generationError}</span>}
            <div className="portable-expand-options">
              <button className="portable-expand-scale" onClick={() => setExpandScale((value) => value === '1.5x' ? '2x' : '1.5x')}>{expandScale}⌄</button>
              <div className="portable-toolbar-divider" />
              {['原比例', '1:1', '3:4', '4:3', '16:9'].map((ratio) => (
                <button key={ratio} className={expandRatio === ratio ? 'is-active' : ''} onClick={() => setExpandRatio(ratio)}>
                  <EqualRatio size="18" fill="currentColor" />{ratio}
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {assetModalOpen && (
        <div className="portable-asset-backdrop" role="presentation" onMouseDown={() => setAssetModalOpen(false)}>
          <section className="portable-asset-modal" role="dialog" aria-modal="true" aria-labelledby="portable-asset-title" onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <h2 id="portable-asset-title">资产选取</h2>
              <button onClick={() => setAssetModalOpen(false)} aria-label="关闭资产选取">×</button>
            </header>
            <div className="portable-asset-tabs" role="tablist">
              {([['all', '所有图片'], ['hd', '超清'], ['favorite', '收藏']] as const).map(([key, label]) => (
                <button key={key} className={assetTab === key ? 'is-active' : ''} onClick={() => setAssetTab(key)} role="tab" aria-selected={assetTab === key}>{label}</button>
              ))}
            </div>
            <div className="portable-asset-grid">
              {visibleAssets.length ? visibleAssets.map((asset) => {
                const selected = selectedAssetIds.has(asset.id);
                return (
                  <button
                    key={asset.id}
                    className={`portable-asset-card ${selected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedAssetIds((current) => {
                      const next = new Set(current);
                      if (next.has(asset.id)) next.delete(asset.id);
                      else next.add(asset.id);
                      return next;
                    })}
                    aria-pressed={selected}
                    title={asset.title}
                  >
                    <img src={asset.url} alt={asset.title} />
                    <span className="portable-asset-check">{selected ? '✓' : ''}</span>
                  </button>
                );
              }) : (
                <div className="portable-asset-empty">
                  <strong>暂无可导入资产</strong>
                  <span>先在灵感或生图页面生成、收藏图片，它们会出现在这里</span>
                </div>
              )}
            </div>
            <footer>
              <span>已选 {selectedAssetIds.size} 张图片</span>
              <button disabled={!selectedAssetIds.size} onClick={() => void importSelectedAssets()}>确认</button>
            </footer>
          </section>
        </div>
      )}

      <section
        className={`portable-ai-composer ${composerExpanded ? 'is-expanded' : 'is-collapsed'} ${expandMode ? 'is-hidden' : ''}`}
        aria-label="AI 生成图片"
      >
        {!composerExpanded ? (
          <button
            className="portable-composer-collapsed"
            onClick={() => setComposerExpanded(true)}
            aria-label="展开 AI 创作输入框"
          >
            <span className="portable-composer-upload" aria-hidden>＋</span>
            <span className="portable-composer-placeholder">
              输入想法、剧本或上传参考，支持 “/” 使用技能，@ 添加主体，和 Agent 一起创作
            </span>
            <span className="portable-composer-submit" aria-hidden>↑</span>
          </button>
        ) : (
          <div className="portable-composer-expanded">
            <button
              className="portable-composer-close"
              onClick={() => setComposerExpanded(false)}
              aria-label="收起 AI 创作输入框"
            >
              ×
            </button>
            <div className="portable-composer-input-row">
              {referenceImageUrl ? (
                <div className="portable-composer-reference">
                  <img src={referenceImageUrl} alt="生成参考图" />
                  <button onClick={() => setReferenceImageUrl('')} aria-label="移除参考图">×</button>
                </div>
              ) : (
                <button className="portable-composer-upload portable-composer-upload--large" title="可直接拖入图片到画布" aria-label="添加参考图">
                  ＋
                </button>
              )}
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void handleGenerate();
                  }
                }}
                placeholder="输入想法、剧本或上传参考，和 Agent 一起创作"
                rows={2}
                autoFocus
              />
            </div>
            <div className="portable-ai-composer__footer">
              <div className="portable-composer-modes">
                <button className="is-active" type="button"><Robot size="15" fill="currentColor" /> Agent 模式</button>
                <div className="portable-composer-option">
                  <button type="button" onClick={() => { setModelMenuOpen((open) => !open); setSettingsMenuOpen(false); setRatioMenuOpen(false); }}>
                    <MagicWand size="15" fill="currentColor" /> {selectedModel?.name || (imageModels.length ? '选择模型' : '模型加载中…')}<Down size="13" fill="currentColor" />
                  </button>
                  {modelMenuOpen && (
                    <div className="portable-composer-menu portable-model-menu">
                      <strong>选择模型</strong>
                      {imageModels.length ? imageModels.map((model) => (
                        <button
                          key={model.key}
                          className={model.key === selectedModelKey ? 'is-selected' : ''}
                          onClick={() => {
                            setSelectedModelKey(model.key);
                            localStorage.setItem('selectedModelKey', model.key);
                            setModelMenuOpen(false);
                          }}
                        >
                          <span><b>{model.name}</b><small>{model.description}</small></span>
                          {model.key === selectedModelKey && <i>✓</i>}
                        </button>
                      )) : <p>暂无可用图像模型</p>}
                    </div>
                  )}
                </div>
                <div className="portable-composer-option">
                  <button type="button" onClick={() => { setSettingsMenuOpen((open) => !open); setModelMenuOpen(false); setRatioMenuOpen(false); }}>
                    <SettingTwo size="15" fill="currentColor" /> 自定义
                  </button>
                  {settingsMenuOpen && (
                    <div className="portable-composer-menu portable-settings-menu">
                      <strong>生成偏好</strong>
                      <label>生成数量</label>
                      <div className="portable-choice-row">
                        {[1, 2, 4].map((count) => (
                          <button key={count} className={selectedCount === count ? 'is-selected' : ''} onClick={() => setSelectedCount(count)}>{count} 张</button>
                        ))}
                      </div>
                      <label>清晰度</label>
                      <div className="portable-choice-row portable-choice-row--resolution">
                        {RESOLUTIONS.map((resolution) => (
                          <button
                            key={resolution}
                            className={selectedResolution === resolution ? 'is-selected' : ''}
                            onClick={() => {
                              setSelectedResolution(resolution);
                              localStorage.setItem('selectedResolution', resolution);
                            }}
                          >{resolution}</button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="portable-composer-option">
                  <button type="button" onClick={() => { setRatioMenuOpen((open) => !open); setModelMenuOpen(false); setSettingsMenuOpen(false); }}>
                    <EqualRatio size="15" fill="currentColor" /> {selectedRatio}
                  </button>
                  {ratioMenuOpen && (
                    <div className="portable-composer-menu portable-ratio-menu">
                      <strong>选择比例</strong>
                      <div className="portable-ratio-grid">
                        {ASPECT_RATIOS.map((ratio) => (
                          <button
                            key={ratio}
                            className={selectedRatio === ratio ? 'is-selected' : ''}
                            onClick={() => {
                              setSelectedRatio(ratio);
                              localStorage.setItem('selectedRatio', ratio);
                              setRatioMenuOpen(false);
                            }}
                          >
                            <span className="portable-ratio-shape" />
                            {ratio}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <span className={generationError ? 'portable-composer-error' : ''}>
                {generationError}
              </span>
              <button
                className="portable-generate-button"
                disabled={!prompt.trim() || isGenerating}
                onClick={() => void handleGenerate()}
              >
                {isGenerating ? '生成中…' : '↑'}
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="portable-zoom-controls">
        <button onClick={() => { editorRef.current?.zoomOut(undefined, { animation: { duration: 120 } }); refreshZoom(); }}>−</button>
        <button onClick={() => { editorRef.current?.resetZoom(undefined, { animation: { duration: 120 } }); refreshZoom(); }}>{zoom}%</button>
        <button onClick={() => { editorRef.current?.zoomIn(undefined, { animation: { duration: 120 } }); refreshZoom(); }}>＋</button>
        <button onClick={() => { editorRef.current?.zoomToFit({ animation: { duration: 180 } }); refreshZoom(); }}>适应</button>
      </div>
    </main>
  );
}
