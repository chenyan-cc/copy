'use client';

// 模型配置面板：Base URL + API Key + 模型（OpenAI 兼容格式），与 canvas.best 的配置方式一致
// 未配置时画布自动使用 Pollinations 免费生图

import { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { canvasTheme } from './canvas-theme';
import { defaultGenerationConfig, isApiConfigured, type GenerationConfig } from './canvas-generation';

const SIZE_OPTIONS = ['1024x1024', '1536x1024', '1024x1536'];

const PRESETS = [
  { label: 'ChatGPT2API', baseUrl: 'http://localhost:8000/v1', model: 'gpt-image-2' },
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-image-1' },
  { label: '豆包·方舟', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-seedream-4-0-250828' },
  { label: '通义·百炼', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'wan2.2-t2i-flash' },
];

type CanvasSettingsModalProps = {
  config: GenerationConfig;
  onSave: (config: GenerationConfig) => void;
  onClose: () => void;
};

export function CanvasSettingsModal({ config, onSave, onClose }: CanvasSettingsModalProps) {
  const theme = canvasTheme;
  const [draft, setDraft] = useState<GenerationConfig>(config);
  const [showKey, setShowKey] = useState(false);

  const update = (patch: Partial<GenerationConfig>) => setDraft((prev) => ({ ...prev, ...patch }));

  const inputStyle: React.CSSProperties = {
    background: theme.node.panel,
    borderColor: theme.toolbar.border,
    color: theme.node.text,
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60"
      data-canvas-no-zoom
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onClose}
    >
      <div
        className="w-[440px] max-w-[90vw] rounded-2xl border p-5"
        style={{ background: theme.toolbar.panel, borderColor: theme.toolbar.border, boxShadow: '0 24px 64px rgba(0,0,0,.5)' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-[14px] font-medium text-white">生图模型配置</h3>
          <button
            className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: theme.toolbar.item }}
            onClick={onClose}
            aria-label="关闭"
          >
            <X size={15} />
          </button>
        </div>
        <p className="mb-4 text-[11px] leading-relaxed" style={{ color: theme.node.faint }}>
          填写 OpenAI 兼容接口后使用你自己的模型生图（支持 chatgpt2api 等自托管服务）；留空则使用 Pollinations 免费服务。配置仅保存在本地浏览器。
        </p>

        {/* 常用渠道快速填充 */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="rounded-lg border px-2.5 py-1 text-[11px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
              style={{ borderColor: theme.toolbar.border, color: theme.toolbar.item }}
              onClick={() => update({ baseUrl: preset.baseUrl, model: preset.model })}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-[11px]" style={{ color: theme.node.muted }}>
          Base URL
        </label>
        <input
          type="text"
          value={draft.baseUrl}
          placeholder="https://api.openai.com/v1"
          className="mb-3 w-full rounded-lg border px-3 py-2 text-[12px] outline-none"
          style={inputStyle}
          onChange={(event) => update({ baseUrl: event.target.value })}
        />

        <label className="mb-1 block text-[11px]" style={{ color: theme.node.muted }}>
          API Key
        </label>
        <div className="relative mb-3">
          <input
            type={showKey ? 'text' : 'password'}
            value={draft.apiKey}
            placeholder="sk-..."
            className="w-full rounded-lg border px-3 py-2 pr-9 text-[12px] outline-none"
            style={inputStyle}
            onChange={(event) => update({ apiKey: event.target.value })}
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2"
            style={{ color: theme.node.faint }}
            onClick={() => setShowKey((show) => !show)}
            aria-label={showKey ? '隐藏 Key' : '显示 Key'}
          >
            {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>

        <label className="mb-1 block text-[11px]" style={{ color: theme.node.muted }}>
          模型
        </label>
        <input
          type="text"
          value={draft.model}
          placeholder="gpt-image-2 / gpt-image-1 / doubao-seedream-4-0"
          className="mb-3 w-full rounded-lg border px-3 py-2 text-[12px] outline-none"
          style={inputStyle}
          onChange={(event) => update({ model: event.target.value })}
        />

        <label className="mb-1 block text-[11px]" style={{ color: theme.node.muted }}>
          尺寸
        </label>
        <div className="mb-5 flex gap-1.5">
          {SIZE_OPTIONS.map((size) => (
            <button
              key={size}
              type="button"
              className="rounded-lg border px-2.5 py-1 text-[11px] transition-colors"
              style={{
                borderColor: draft.size === size ? theme.toolbar.activeText : theme.toolbar.border,
                color: draft.size === size ? theme.toolbar.activeText : theme.toolbar.item,
                background: draft.size === size ? theme.toolbar.activeBg : 'transparent',
              }}
              onClick={() => update({ size })}
            >
              {size}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px]" style={{ color: theme.node.faint }}>
            当前：{isApiConfigured(draft) ? '正式接口' : 'Pollinations 免费服务'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-xl border px-3 py-1.5 text-[12px] transition-colors hover:bg-[rgba(255,255,255,0.06)]"
              style={{ borderColor: theme.toolbar.border, color: theme.toolbar.item }}
              onClick={() => setDraft(defaultGenerationConfig)}
            >
              清空
            </button>
            <button
              type="button"
              className="rounded-xl px-4 py-1.5 text-[12px] font-medium"
              style={{ background: theme.toolbar.activeText, color: '#0F0F12' }}
              onClick={() => {
                onSave(draft);
                onClose();
              }}
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
