'use client';

import { useState, useEffect } from 'react';

interface ImageDetailModalProps {
  imageUrl: string;
  title: string;
  prompt: string;
  model?: string;
  ratio?: string;
  onClose: () => void;
  onMakeSame?: (prompt: string) => void;
  onUseAsReference?: (prompt: string, imageUrl: string) => void;
  onFavorite?: (imageUrl: string, prompt: string, model?: string, ratio?: string) => void;
  isFavorite?: boolean;
}

export default function ImageDetailModal({
  imageUrl,
  title,
  prompt,
  model = '未知模型',
  ratio = '3:4',
  onClose,
  onMakeSame,
  onUseAsReference,
  onFavorite,
  isFavorite = false,
}: ImageDetailModalProps) {
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [computedRatio, setComputedRatio] = useState<string | null>(null);
  const shouldTruncate = prompt.length > 300;
  const displayPrompt = shouldTruncate && !promptExpanded ? prompt.slice(0, 300) + '...' : prompt;

  const handleFavorite = () => {
    onFavorite?.(imageUrl, prompt, model, ratio);
  };

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  // 加载图片获取实际尺寸并计算比例
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      setImageDimensions({ width: w, height: h });
      // 计算最接近的标准比例
      const actualRatio = w / h;
      const standardRatios = [
        { ratio: '1:1', value: 1 },
        { ratio: '3:4', value: 0.75 },
        { ratio: '4:3', value: 1.333 },
        { ratio: '9:16', value: 0.5625 },
        { ratio: '16:9', value: 1.7778 },
        { ratio: '2:3', value: 0.6667 },
        { ratio: '3:2', value: 1.5 },
      ];
      let closest = '未知比例';
      let minDiff = Infinity;
      for (const r of standardRatios) {
        const diff = Math.abs(actualRatio - r.value);
        if (diff < minDiff) {
          minDiff = diff;
          closest = r.ratio;
        }
      }
      setComputedRatio(closest);
    };
    img.src = imageUrl;
  }, [imageUrl]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Modal Content */}
      <div
        className="relative w-[90vw] max-w-[1200px] h-[85vh] bg-[#0F0F12] rounded-2xl overflow-hidden flex"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left - Image */}
        <div className="flex-1 flex items-center justify-center bg-black p-8 min-w-0">
          <img
            src={imageUrl}
            alt={title}
            className="max-w-full max-h-full object-contain rounded-lg"
          />
        </div>

        {/* Right - Details Panel */}
        <div className="w-[400px] bg-[#15161A] flex flex-col border-l border-[rgba(255,255,255,0.08)]">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center">
                <span className="text-sm font-bold text-white">A</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] text-white font-medium">{title}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleFavorite}
                className={`flex items-center gap-1 text-[13px] transition-colors ${isFavorite ? 'text-[#fbbf24]' : 'text-[#8b8c8f] hover:text-white'}`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill={isFavorite ? 'currentColor' : 'none'}>
                  <path d="M8 2.5L9.5 5.5L12.8 6L10.4 8.3L11 11.6L8 10L5 11.6L5.6 8.3L3.2 6L6.5 5.5L8 2.5Z" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                {isFavorite ? '已收藏' : '收藏'}
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* Prompt Section */}
            <div className="mb-4">
              <h3 className="text-[13px] text-[#8b8c8f] mb-2">图片提示词</h3>
              <p className="text-[13px] text-[#e0e0e0] leading-relaxed whitespace-pre-wrap">
                {displayPrompt}
              </p>
              {shouldTruncate && (
                <button
                  onClick={() => setPromptExpanded(!promptExpanded)}
                  className="mt-2 text-[13px] text-[#00c8d4] hover:text-[#00d8e4] transition-colors flex items-center gap-1"
                >
                  {promptExpanded ? '收起' : '展开'}
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    className={`transition-transform ${promptExpanded ? 'rotate-180' : ''}`}
                  >
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>

            {/* Parameters */}
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-[12px] px-2 py-1 rounded bg-[#1a1b1e] text-[#8b8c8f]">
                {model}
              </span>
              <span className="text-[12px] px-2 py-1 rounded bg-[#1a1b1e] text-[#8b8c8f]">
                {computedRatio || ratio || '未知比例'}
              </span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-[rgba(255,255,255,0.08)] flex gap-3">
            <button
              onClick={() => onMakeSame?.(prompt)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1a1b1e] text-[13px] text-white hover:bg-[#25272c] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v10M4 9l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              做同款
            </button>
            <button 
              onClick={() => onUseAsReference?.(prompt, imageUrl)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#00c8d4] text-[13px] text-black font-medium hover:bg-[#00d8e4] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="3" y="3" width="10" height="10" rx="1" stroke="currentColor" strokeWidth="1.5" />
                <path d="M6 8h4M8 6v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              用作参考图
            </button>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[rgba(0,0,0,0.5)] flex items-center justify-center text-white hover:bg-[rgba(0,0,0,0.7)] transition-colors z-10"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
