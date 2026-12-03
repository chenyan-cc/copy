'use client';

import { ChangeEvent, DragEvent, PointerEvent as ReactPointerEvent, WheelEvent, useEffect, useRef, useState } from 'react';
import UploadIcon from './components/upload-icon';
import type { BatchImage, CompressionMode, LocalImage, OutputFormat } from './types';
import { formatBytes, getOutputFileName } from './utils/file';

function LargeFileCompressor() {
  const inputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<LocalImage | null>(null);
  const [image, setImage] = useState<LocalImage | null>(null);
  const [quality, setQuality] = useState(80);
  const [format, setFormat] = useState<OutputFormat>('image/webp');
  const [working, setWorking] = useState(false);
  const [compressionMessage, setCompressionMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [previewPosition, setPreviewPosition] = useState({ x: 0, y: 0 });
  const [draggingPreview, setDraggingPreview] = useState(false);
  const pointerStartRef = useRef({ x: 0, y: 0, imageX: 0, imageY: 0 });
  const pngWorkerRef = useRef<Worker | null>(null);

  useEffect(() => { imageRef.current = image; }, [image]);
  useEffect(() => () => {
    pngWorkerRef.current?.terminate();
    if (imageRef.current?.sourceUrl) URL.revokeObjectURL(imageRef.current.sourceUrl);
    if (imageRef.current?.resultUrl) URL.revokeObjectURL(imageRef.current.resultUrl);
  }, []);

  const loadFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const sourceFormat = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
    if (sourceFormat === 'image/jpeg' || sourceFormat === 'image/png' || sourceFormat === 'image/webp') {
      setFormat(sourceFormat);
    }
    setZoom(100);
    setPreviewPosition({ x: 0, y: 0 });
    setCompressionMessage(null);
    const sourceUrl = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => {
      setImage(previous => {
        if (previous?.sourceUrl) URL.revokeObjectURL(previous.sourceUrl);
        if (previous?.resultUrl) URL.revokeObjectURL(previous.resultUrl);
        return { file, sourceUrl, width: element.naturalWidth, height: element.naturalHeight };
      });
    };
    element.src = sourceUrl;
  };

  const compress = async () => {
    if (!image) return;
    setWorking(true);
    setCompressionMessage(null);
    setImage(previous => {
      if (!previous) return previous;
      if (previous.resultUrl) URL.revokeObjectURL(previous.resultUrl);
      return { ...previous, resultBlob: undefined, resultUrl: undefined };
    });
    try {
      let result: Blob | null = null;
      let selectedQuality = quality;
      if (format === 'image/png') {
        // PNG 原图直接交给 OxiPNG，避免 Canvas 重绘丢失原有压缩结构。
        let pngData: ArrayBuffer = await image.file.arrayBuffer();
        if (image.file.type !== 'image/png') {
          const source = new Image();
          source.src = image.sourceUrl;
          await source.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext('2d', { alpha: true });
          if (!context) throw new Error('无法创建图片处理画布');
          context.drawImage(source, 0, 0);
          const pngBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG 编码失败')), 'image/png');
          });
          if (pngBlob.type !== 'image/png') throw new Error('当前浏览器不支持 PNG 输出');
          pngData = await pngBlob.arrayBuffer();
        }
        const optimized = await new Promise<ArrayBuffer>((resolve, reject) => {
          const worker = new Worker(new URL('./png-optimizer.worker.ts', import.meta.url));
          pngWorkerRef.current = worker;
          const timeout = window.setTimeout(() => {
            worker.terminate();
            if (pngWorkerRef.current === worker) pngWorkerRef.current = null;
            reject(new Error('PNG 优化耗时过长，已停止处理。原图保持不变。'));
          }, 120_000);
          worker.onmessage = (event: MessageEvent<{ result?: ArrayBuffer; error?: string }>) => {
            window.clearTimeout(timeout);
            worker.terminate();
            if (pngWorkerRef.current === worker) pngWorkerRef.current = null;
            if (event.data.result) resolve(event.data.result);
            else reject(new Error(event.data.error || 'PNG 优化失败'));
          };
          worker.onerror = () => {
            window.clearTimeout(timeout);
            worker.terminate();
            if (pngWorkerRef.current === worker) pngWorkerRef.current = null;
            reject(new Error('PNG 编码器加载失败，请刷新页面后重试。'));
          };
          const level = image.width * image.height > 40_000_000 ? 1 : 2;
          worker.postMessage({ data: pngData, level }, [pngData]);
        });
        const candidate = new Blob([optimized], { type: 'image/png' });
        if (candidate.size < image.file.size) result = candidate;
      } else {
        const source = new Image();
        source.src = image.sourceUrl;
        await source.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d', { alpha: true });
        if (!context) throw new Error('无法创建图片处理画布');
        context.drawImage(source, 0, 0);
        const qualitySteps = Array.from(new Set([quality, ...Array.from({ length: 8 }, (_, index) => Math.max(20, quality - (index + 1) * 10))]));
        for (const candidateQuality of qualitySteps) {
          const candidate = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(value => value ? resolve(value) : reject(new Error('压缩失败')), format, candidateQuality / 100);
          });
          if (candidate.type !== format) throw new Error('当前浏览器不支持所选输出格式');
          if (candidate.size < image.file.size) {
            result = candidate;
            selectedQuality = candidateQuality;
            break;
          }
        }
      }

      if (!result) {
        setCompressionMessage(format === 'image/png'
          ? 'PNG 已经过专用编码器优化，但仍未小于原图。可尝试切换为 WebP。'
          : '在当前尺寸和质量范围内，输出未能小于原图。可尝试换用 WebP 或使用批量压缩。');
        return;
      }

      const resultUrl = URL.createObjectURL(result);
      setImage(previous => {
        if (!previous || previous.sourceUrl !== image.sourceUrl) {
          URL.revokeObjectURL(resultUrl);
          return previous;
        }
        if (previous.resultUrl) URL.revokeObjectURL(previous.resultUrl);
        return { ...previous, resultBlob: result, resultUrl };
      });
      if (selectedQuality < quality) setCompressionMessage(`为确保文件变小，已自动使用 ${selectedQuality}% 质量编码。`);
    } catch (error) {
      setCompressionMessage(error instanceof Error ? error.message : '图片压缩失败，请重试。');
    } finally {
      setWorking(false);
    }
  };

  const clearResult = () => {
    setCompressionMessage(null);
    setImage(previous => {
      if (!previous?.resultUrl) return previous;
      URL.revokeObjectURL(previous.resultUrl);
      return { ...previous, resultBlob: undefined, resultUrl: undefined };
    });
  };

  const download = () => {
    if (!image?.resultUrl) return;
    const anchor = document.createElement('a');
    anchor.href = image.resultUrl;
    anchor.download = getOutputFileName(image.file.name, format);
    anchor.click();
  };

  const resetPreview = () => {
    setZoom(100);
    setPreviewPosition({ x: 0, y: 0 });
  };

  const handlePreviewWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const direction = event.deltaY < 0 ? 10 : -10;
    setZoom(value => Math.min(300, Math.max(25, value + direction)));
  };

  const handlePreviewPointerDown = (event: ReactPointerEvent<HTMLImageElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      imageX: previewPosition.x,
      imageY: previewPosition.y,
    };
    setDraggingPreview(true);
  };

  const handlePreviewPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingPreview) return;
    setPreviewPosition({
      x: pointerStartRef.current.imageX + event.clientX - pointerStartRef.current.x,
      y: pointerStartRef.current.imageY + event.clientY - pointerStartRef.current.y,
    });
  };

  const stopPreviewDragging = () => setDraggingPreview(false);

  if (!image) {
    return (
      <div className="large-upload-shell flex flex-1 items-center justify-center">
        <div className="large-upload-content w-full">
          <div className="large-upload-heading mb-8 text-center">
            <h1 className="large-upload-title text-[22px] font-semibold text-white">压缩大尺寸图片</h1>
            <p className="mt-2 text-[13px] text-[#6b6c70]">图片仅在当前浏览器中处理，不会上传到服务器</p>
          </div>
          <button
            onClick={() => inputRef.current?.click()}
            onDragOver={event => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event: DragEvent<HTMLButtonElement>) => {
              event.preventDefault();
              setDragging(false);
              loadFile(event.dataTransfer.files[0]);
            }}
            className={`large-upload-box group flex w-full flex-col items-center justify-center border p-10 transition-all ${
              dragging
                ? 'border-[#00c8d4] bg-[rgba(0,200,212,0.08)] shadow-[0_0_0_3px_rgba(0,200,212,0.06)]'
                : 'border-[rgba(255,255,255,0.06)] bg-[#1B1C21] hover:border-[rgba(0,200,212,0.4)] hover:bg-[#1d1e23]'
            }`}
          >
            <span className="mb-5 flex h-[64px] w-[64px] items-center justify-center rounded-2xl bg-[rgba(0,200,212,0.1)] text-[#00c8d4] transition-transform group-hover:-translate-y-0.5">
              <UploadIcon />
            </span>
            <span className="text-[16px] font-medium text-white">拖拽图片到这里，或点击选择</span>
            <span className="mt-2 text-[12px] text-[#6b6c70]">支持 JPG、PNG、WebP · 建议单次处理一张图片</span>
          </button>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event: ChangeEvent<HTMLInputElement>) => loadFile(event.target.files?.[0])} />
          <div className="large-upload-benefits mt-6 flex items-center justify-center gap-6 text-[12px] text-[#55565b]">
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#00c8d4]" />本地处理</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#00c8d4]" />隐私安全</span>
            <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-[#00c8d4]" />原图不上传</span>
          </div>
        </div>
      </div>
    );
  }

  const saved = image.resultBlob ? Math.max(0, Math.round((1 - image.resultBlob.size / image.file.size) * 100)) : 0;

  return (
    <div className="large-editor-layout flex flex-1 min-h-0 gap-4 px-6 pb-6">
      <section className="large-preview-panel flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-[rgba(255,255,255,0.06)] bg-[#18181b]">
        <div className="flex h-[48px] shrink-0 items-center justify-between border-b border-[rgba(255,255,255,0.06)] px-4">
          <div className="min-w-0">
            <p className="truncate text-[13px] text-white">{image.file.name}</p>
            <p className="text-[11px] text-[#6b6c70]">{image.width} × {image.height} · {formatBytes(image.file.size)}</p>
          </div>
          <button onClick={() => setImage(null)} className="rounded-lg px-3 py-1.5 text-[12px] text-[#8b8c8f] hover:bg-[rgba(255,255,255,0.06)] hover:text-white">更换图片</button>
        </div>
        <div
          className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#111114] p-6 ${draggingPreview ? 'cursor-grabbing' : 'cursor-grab'}`}
          onWheel={handlePreviewWheel}
          onPointerMove={handlePreviewPointerMove}
          onPointerUp={stopPreviewDragging}
          onPointerCancel={stopPreviewDragging}
          onPointerLeave={stopPreviewDragging}
        >
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(45deg,#202024 25%,transparent 25%),linear-gradient(-45deg,#202024 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#202024 75%),linear-gradient(-45deg,transparent 75%,#202024 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0,0 10px,10px -10px,-10px 0' }} />
          <img
            src={image.resultUrl || image.sourceUrl}
            alt="图片预览"
            draggable={false}
            onPointerDown={handlePreviewPointerDown}
            className={`relative max-h-full max-w-full select-none rounded object-contain shadow-[0_12px_40px_rgba(0,0,0,0.28)] ${draggingPreview ? '' : 'transition-transform duration-150'}`}
            style={{ transform: `translate(${previewPosition.x}px, ${previewPosition.y}px) scale(${zoom / 100})`, touchAction: 'none' }}
          />
          <span className="absolute bottom-4 left-4 rounded-md bg-[rgba(15,15,18,0.82)] px-2 py-1 text-[11px] text-[#b0b1b4] backdrop-blur">{image.resultUrl ? '压缩预览' : '原图预览'}</span>
          <div className="absolute bottom-4 right-4 flex h-[32px] items-center overflow-hidden rounded-lg border border-[rgba(255,255,255,0.08)] bg-[rgba(15,15,18,0.86)] text-[#b0b1b4] shadow-lg backdrop-blur">
            <button
              aria-label="缩小预览"
              onClick={() => setZoom(value => Math.max(25, value - 25))}
              disabled={zoom <= 25}
              className="flex h-full w-8 items-center justify-center text-[18px] hover:bg-[rgba(255,255,255,0.08)] hover:text-white disabled:opacity-30"
            >−</button>
            <button
              aria-label="恢复默认缩放"
              onClick={resetPreview}
              className="h-full min-w-[52px] border-x border-[rgba(255,255,255,0.08)] px-2 text-[11px] tabular-nums hover:bg-[rgba(255,255,255,0.08)] hover:text-white"
            >{zoom}%</button>
            <button
              aria-label="放大预览"
              onClick={() => setZoom(value => Math.min(300, value + 25))}
              disabled={zoom >= 300}
              className="flex h-full w-8 items-center justify-center text-[18px] hover:bg-[rgba(255,255,255,0.08)] hover:text-white disabled:opacity-30"
            >+</button>
          </div>
        </div>
      </section>

      <aside className="large-settings-panel flex w-[300px] shrink-0 flex-col rounded-xl border border-[rgba(255,255,255,0.06)] bg-[#18181b] p-4">
        <h2 className="text-[15px] font-medium text-white">压缩设置</h2>
        <div className="mt-5">
          <label className="mb-2 block text-[12px] text-[#8b8c8f]">输出格式</label>
          <div className="grid grid-cols-3 gap-1.5">
            {([['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']] as const).map(([value, label]) => (
              <button key={value} onClick={() => { setFormat(value); clearResult(); }} className={`h-[32px] rounded-lg text-[12px] transition-colors ${format === value ? 'bg-[rgba(0,200,212,0.12)] text-[#00c8d4] ring-1 ring-inset ring-[rgba(0,200,212,0.3)]' : 'bg-[rgba(255,255,255,0.05)] text-[#8b8c8f] hover:bg-[rgba(255,255,255,0.08)]'}`}>{label}</button>
            ))}
          </div>
        </div>
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-[12px]"><label className="text-[#8b8c8f]">图片质量</label><span className="text-white">{quality}%</span></div>
          <input aria-label="图片质量" type="range" min="20" max="100" value={quality} disabled={format === 'image/png'} onChange={event => { setQuality(Number(event.target.value)); clearResult(); }} className="h-1 w-full cursor-pointer accent-[#00c8d4] disabled:cursor-not-allowed disabled:opacity-40" />
          <div className="mt-2 flex justify-between text-[10px] text-[#55565b]"><span>更小文件</span><span>更高质量</span></div>
          {format === 'image/png' && <p className="mt-2 text-[11px] text-[#6b6c70]">PNG 使用 OxiPNG 无损优化，质量不会改变。</p>}
        </div>
        <div className="mt-6 space-y-2 rounded-lg bg-[rgba(255,255,255,0.035)] p-3">
          <div className="flex justify-between text-[12px]"><span className="text-[#6b6c70]">原始大小</span><span className="text-[#b0b1b4]">{formatBytes(image.file.size)}</span></div>
          <div className="flex justify-between text-[12px]"><span className="text-[#6b6c70]">压缩后</span><span className="text-white">{image.resultBlob ? formatBytes(image.resultBlob.size) : '—'}</span></div>
          <div className="flex justify-between text-[12px]"><span className="text-[#6b6c70]">节省空间</span><span className="text-[#00c8d4]">{image.resultBlob ? `${saved}%` : '—'}</span></div>
        </div>
        {compressionMessage && <p role="status" className="mt-3 text-[11px] leading-5 text-[#b0b1b4]">{compressionMessage}</p>}
        <div className="mt-auto space-y-2 pt-6">
          <button onClick={compress} disabled={working} className="h-[40px] w-full rounded-lg bg-[#00c8d4] text-[13px] font-medium text-[#071416] transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60">{working ? '正在压缩…' : '开始压缩'}</button>
          {image.resultUrl && <button onClick={download} className="h-[40px] w-full rounded-lg bg-[rgba(255,255,255,0.07)] text-[13px] text-white hover:bg-[rgba(255,255,255,0.1)]">下载压缩图片</button>}
        </div>
      </aside>
    </div>
  );
}

function BatchCompressor() {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<BatchImage[]>([]);
  const [items, setItems] = useState<BatchImage[]>([]);
  const [dragging, setDragging] = useState(false);

  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => () => itemsRef.current.forEach(item => {
    URL.revokeObjectURL(item.previewUrl);
    if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
  }), []);

  const compressItem = async (item: BatchImage) => {
    setItems(previous => previous.map(value => value.id === item.id ? { ...value, status: 'compressing', error: undefined } : value));
    try {
      const body = new FormData();
      body.append('file', item.file);
      const response = await fetch('/api/compress/batch', { method: 'POST', body });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || '压缩失败');
      }
      const resultBlob = await response.blob();
      const resultUrl = URL.createObjectURL(resultBlob);
      setItems(previous => previous.map(value => {
        if (value.id !== item.id) return value;
        if (value.resultUrl) URL.revokeObjectURL(value.resultUrl);
        return { ...value, status: 'done', resultBlob, resultUrl };
      }));
    } catch (error) {
      setItems(previous => previous.map(value => value.id === item.id ? { ...value, status: 'error', error: error instanceof Error ? error.message : '压缩失败' } : value));
    }
  };

  const addFiles = (files: FileList | File[]) => {
    const images = Array.from(files).filter(file => file.type.startsWith('image/'));
    const newItems = images.map(file => ({ id: `${file.name}-${file.size}-${crypto.randomUUID()}`, file, previewUrl: URL.createObjectURL(file), status: 'waiting' as const }));
    setItems(previous => [...previous, ...newItems]);
    newItems.forEach(item => void compressItem(item));
  };

  const remove = (id: string) => setItems(previous => {
    const target = previous.find(item => item.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    if (target?.resultUrl) URL.revokeObjectURL(target.resultUrl);
    return previous.filter(item => item.id !== id);
  });

  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0);
  const completedItems = items.filter(item => item.status === 'done' && item.resultUrl && item.resultBlob);
  const compressedSize = completedItems.reduce((sum, item) => sum + (item.resultBlob?.size || 0), 0);

  const downloadItem = (item: BatchImage) => {
    if (!item.resultUrl) return;
    const anchor = document.createElement('a');
    anchor.href = item.resultUrl;
    anchor.download = getOutputFileName(item.file.name, item.resultBlob?.type);
    anchor.click();
  };

  const downloadAll = () => completedItems.forEach((item, index) => {
    window.setTimeout(() => downloadItem(item), index * 180);
  });

  return (
    <div className="batch-page flex flex-1 min-h-0 flex-col overflow-y-auto px-6 pb-8">
      <div className="batch-content mx-auto w-full">
        <div className="batch-heading text-center">
          <h1 className="text-[22px] font-semibold text-white">批量压缩图片</h1>
          <p className="mt-2 text-[13px] text-[#6b6c70]">添加多张图片，一次完成智能压缩</p>
        </div>

        <section className="batch-upload-card overflow-hidden">
          <button onClick={() => inputRef.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }} className={`batch-drop-zone flex w-full flex-col items-center justify-center border bg-[#1B1C21] transition-all ${dragging ? 'border-[#00c8d4] bg-[rgba(0,200,212,0.08)] shadow-[0_0_0_3px_rgba(0,200,212,0.06)]' : 'border-[rgba(255,255,255,0.06)] hover:border-[rgba(0,200,212,0.4)] hover:bg-[#1d1e23]'}`}>
            <span className="mb-4 flex h-[60px] w-[60px] items-center justify-center rounded-2xl bg-[rgba(0,200,212,0.1)] text-[#00c8d4]"><UploadIcon size={32} /></span>
            <span className="text-[16px] font-medium text-white">将图片拖到这里</span>
            <span className="mt-1.5 text-[12px] text-[#8b8c8f]">或点击选择多张图片</span>
            <span className="mt-3 text-[11px] text-[#55565b]">支持 JPG、PNG、WebP · 文件数量与大小以接口规则为准</span>
          </button>
        </section>

        {items.length > 0 && (
          <section className="batch-results mt-4 overflow-hidden border border-[rgba(255,255,255,0.06)] bg-[#18181b]">
            <div className="batch-summary flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] px-5">
              <div><p className="text-[15px] font-medium text-white">已添加 {items.length} 张图片</p><p className="mt-0.5 text-[11px] text-[#6b6c70]">原始文件共 {formatBytes(totalSize)}{completedItems.length > 0 ? ` · 已完成 ${completedItems.length}/${items.length}` : ''}</p></div>
              <div className="flex items-center gap-2"><button onClick={() => inputRef.current?.click()} className="h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] px-3 text-[12px] text-[#b0b1b4] hover:bg-[rgba(255,255,255,0.1)] hover:text-white">继续添加</button><button onClick={downloadAll} disabled={completedItems.length === 0} className="h-[32px] rounded-lg bg-[#00c8d4] px-4 text-[12px] font-medium text-[#071416] disabled:cursor-not-allowed disabled:opacity-45">全部下载</button></div>
            </div>
            <div className="batch-list">
              {items.map(item => (
                <div key={item.id}>
                  <div className="batch-row flex items-center gap-3 px-5">
                    <img src={item.previewUrl} alt="" width={100} height={100} style={{ width: '100px', height: '100px' }} className="shrink-0 rounded-xl bg-[#111114] object-cover" />
                    <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium text-white">{item.file.name}</p><div className="mt-2 flex items-center gap-2 text-[11px] text-[#6b6c70]"><span className="rounded bg-[rgba(0,200,212,0.08)] px-1.5 py-0.5 text-[#00c8d4]">{item.file.type.split('/')[1]?.toUpperCase() || '图片'}</span><span>{formatBytes(item.file.size)}</span></div></div>
                    <div className="batch-status flex min-w-[88px] items-center gap-2">
                      <span className={`h-1.5 w-1.5 rounded-full ${item.status === 'done' ? 'bg-[#00c8d4]' : item.status === 'error' ? 'bg-[#ff5d6c]' : item.status === 'compressing' ? 'animate-pulse bg-[#f5b942]' : 'bg-[#6b6c70]'}`} />
                      <span className={`text-[11px] ${item.status === 'error' ? 'text-[#ff5d6c]' : item.status === 'done' ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>{item.status === 'compressing' ? '压缩中' : item.status === 'done' ? `${formatBytes(item.resultBlob?.size || 0)} · 已节省 ${Math.max(0, Math.round((1 - (item.resultBlob?.size || item.file.size) / item.file.size) * 100))}%` : item.status === 'error' ? (item.error || '压缩失败') : '等待压缩'}</span>
                    </div>
                    <button onClick={() => item.status === 'done' ? downloadItem(item) : item.status === 'error' ? void compressItem(item) : undefined} disabled={item.status === 'waiting' || item.status === 'compressing'} className="h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] px-3 text-[11px] text-[#b0b1b4] hover:bg-[rgba(255,255,255,0.1)] disabled:cursor-not-allowed disabled:text-[#55565b]">{item.status === 'error' ? '重试' : '下载'}</button>
                    <button onClick={() => remove(item.id)} aria-label={`移除 ${item.file.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[18px] text-[#6b6c70] hover:bg-[rgba(255,255,255,0.06)] hover:text-white">×</button>
                  </div>
                  <div className="batch-progress-track" aria-label={item.status === 'compressing' ? '正在压缩' : '压缩进度'}>
                    {item.status === 'compressing' && <span className="batch-progress-value" />}
                  </div>
                </div>
              ))}
            </div>
            <div className="batch-footer flex items-center justify-between px-5"><p className="text-[11px] text-[#55565b]">图片由 Tinify 云端智能压缩，请及时下载处理结果</p><div className="text-right"><p className="text-[12px] text-[#b0b1b4]">{completedItems.length > 0 ? `压缩结果 ${formatBytes(compressedSize)}` : '正在准备压缩结果'}</p></div></div>
          </section>
        )}
      </div>
      <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={event => event.target.files && addFiles(event.target.files)} />
    </div>
  );
}

export default function CompressionTab() {
  const [activeTab, setActiveTab] = useState<CompressionMode>('large');

  return (
    <div className="flex h-full flex-1 flex-col bg-[#0F0F12]">
      <div className="flex shrink-0 items-center justify-between px-6 pb-2 pt-4">
        <div className="flex items-center gap-6">
          <button onClick={() => setActiveTab('large')} className={`text-[18px] font-medium transition-colors ${activeTab === 'large' ? 'text-white' : 'text-[#6b6c70] hover:text-[#8b8c8f]'}`}>大文件压缩</button>
          <button onClick={() => setActiveTab('batch')} className={`text-[18px] font-medium transition-colors ${activeTab === 'batch' ? 'text-white' : 'text-[#6b6c70] hover:text-[#8b8c8f]'}`}>批量压缩</button>
        </div>
        <span className="flex items-center gap-1.5 text-[11px] text-[#55565b]"><span className="h-1.5 w-1.5 rounded-full bg-[#00c8d4]" />压缩工具</span>
      </div>
      {activeTab === 'large' ? <LargeFileCompressor /> : <BatchCompressor />}
      <style jsx global>{`
        .batch-page { padding-top: 34px; }
        .batch-content { max-width: 1080px; }
        .batch-heading { margin-bottom: 24px; }
        .batch-upload-card, .batch-results { border-radius: 12px; }
        .batch-upload-card { padding: 0; }
        .batch-drop-zone { min-height: 270px; border-radius: 12px; }
        .batch-summary {
          min-height: 70px;
          padding-left: 20px !important;
          padding-right: 20px !important;
        }
        .batch-row {
          min-height: 124px;
          padding-left: 20px !important;
          padding-right: 20px !important;
        }
        .batch-progress-track {
          position: relative;
          height: 2px;
          margin: 0 20px;
          overflow: hidden;
          background: #1B1C21;
        }
        .batch-progress-value {
          position: absolute;
          inset: 0 auto 0 0;
          width: 42%;
          background: #00C8D4;
          animation: batch-compression-progress 1.25s ease-out 1 forwards;
        }
        @keyframes batch-compression-progress {
          0% { width: 0; opacity: 0.75; }
          55% { width: 72%; opacity: 1; }
          100% { width: 96%; opacity: 0.82; }
        }
        .batch-footer {
          min-height: 60px;
          padding-left: 20px !important;
          padding-right: 20px !important;
        }
        .large-upload-shell { padding: 0 300px 80px; }
        .large-upload-content, .large-upload-box { min-width: 400px; }
        .large-upload-box { aspect-ratio: 16 / 9; border-radius: 12px; }
        @media (max-height: 760px) {
          .large-upload-shell { padding-bottom: 28px; }
          .large-upload-heading { margin-bottom: 18px; }
          .large-upload-box { max-height: 54vh; }
        }
        @media (max-width: 1399px) {
          .large-upload-shell { padding-left: 160px; padding-right: 160px; }
        }
        @media (max-width: 1099px) {
          .batch-content { max-width: 860px; }
          .large-upload-shell { padding-left: 64px; padding-right: 64px; }
          .large-settings-panel { width: 268px; }
        }
        @media (max-width: 820px) {
          .batch-page { padding: 24px 16px; }
          .batch-heading { margin-bottom: 18px; }
          .batch-drop-zone { min-height: 240px; padding: 24px 16px; }
          .batch-summary { align-items: flex-start; flex-direction: column; gap: 12px; padding-top: 14px; padding-bottom: 14px; }
          .batch-row { align-items: flex-start; flex-wrap: wrap; padding-top: 12px; padding-bottom: 12px; }
          .batch-status { margin-left: 112px; }
          .batch-footer { align-items: flex-start; flex-direction: column; gap: 10px; padding-top: 12px; padding-bottom: 12px; }
          .large-upload-shell { align-items: flex-start; overflow-y: auto; padding: 64px 24px 40px; }
          .large-upload-content, .large-upload-box { min-width: 0; }
          .large-upload-box { min-height: 250px; padding: 28px 20px; }
          .large-editor-layout { overflow-y: auto; flex-direction: column; padding: 0 16px 16px; }
          .large-preview-panel { min-height: 420px; flex: none; }
          .large-settings-panel { width: 100%; min-height: 390px; flex: none; }
        }
        @media (max-width: 520px) {
          .batch-page { padding-left: 12px; padding-right: 12px; }
          .batch-drop-zone { min-height: 220px; }
          .batch-status { margin-left: 0; width: calc(100% - 48px); }
          .large-upload-shell { padding: 44px 16px 28px; }
          .large-upload-heading { margin-bottom: 20px; }
          .large-upload-title { font-size: 20px; }
          .large-upload-box { min-height: 230px; }
          .large-upload-benefits { flex-wrap: wrap; gap: 12px; }
          .large-preview-panel { min-height: 340px; }
        }
      `}</style>
    </div>
  );
}
