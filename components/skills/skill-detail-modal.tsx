'use client';

import { useState } from 'react';
import { X, Play, Download, Trash2, Loader2, Image as ImageIcon } from 'lucide-react';

type SkillInput = {
  name: string;
  type: 'text' | 'select' | 'image' | 'textarea';
  required: boolean;
  placeholder?: string;
  options?: string[];
};

type SkillExecution = {
  runtime: 'comfyui' | 'python' | 'nodejs';
  entry: string;
};

type Skill = {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  author?: string;
  installs?: number;
  installed?: boolean;
  enabled?: boolean;
  inputs?: SkillInput[];
  execution?: SkillExecution;
};

type SkillDetailModalProps = {
  skill: Skill;
  onClose: () => void;
  onUninstall: () => void;
  onSendToCanvas?: (imageUrl: string) => void;
  onExecuteSkill?: (skill: Skill, params: Record<string, string>) => void;
};

export default function SkillDetailModal({ skill, onClose, onUninstall, onSendToCanvas, onExecuteSkill }: SkillDetailModalProps) {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = (name: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setFormData((prev) => ({ ...prev, [name]: e.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleRun = async () => {
    // 校验必填字段
    if (skill.inputs) {
      for (const input of skill.inputs) {
        if (input.required && !formData[input.name]) {
          setError(`请填写必填项：${input.name}`);
          return;
        }
      }
    }

    // 如果提供了画布执行回调，则将技能发送到画布对话面板执行
    if (onExecuteSkill) {
      onExecuteSkill(skill, formData);
      onClose();
      return;
    }

    setIsRunning(true);
    setError(null);
    setResultImage(null);

    // 模拟执行：使用 Pollinations 生成图片作为保底方案
    try {
      const prompt = Object.values(formData).filter(Boolean).join(', ') || skill.description;
      const encodedPrompt = encodeURIComponent(prompt);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&nologo=true&seed=${Date.now()}`;

      // 模拟延迟
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setResultImage(imageUrl);
    } catch (err) {
      setError('执行失败，请重试');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={onClose}
    >
      <div
        className="w-[640px] max-h-[80vh] rounded-2xl overflow-hidden flex flex-col"
        style={{ background: '#1B1C21', border: '1px solid rgba(255,255,255,0.08)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[20px]"
              style={{ background: 'rgba(0,200,212,0.1)' }}
            >
              {skill.icon}
            </div>
            <div>
              <h2 className="text-[16px] font-semibold" style={{ color: '#ffffff' }}>
                {skill.name}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-[11px]" style={{ color: '#8b8c8f' }}>
                  v{skill.version}
                </span>
                {skill.author && (
                  <span className="text-[11px]" style={{ color: '#00c8d4' }}>
                    by {skill.author}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          >
            <X size={16} style={{ color: '#8b8c8f' }} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <p className="text-[13px] mb-4" style={{ color: '#b0b1b4' }}>
            {skill.description}
          </p>

          {/* Input Form */}
          {skill.inputs && skill.inputs.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-[13px] font-medium" style={{ color: '#ffffff' }}>
                参数设置
              </h3>
              {skill.inputs.map((input) => (
                <div key={input.name}>
                  <label className="text-[12px] mb-1.5 block" style={{ color: '#b0b1b4' }}>
                    {input.name}
                    {input.required && <span style={{ color: '#f87171' }}> *</span>}
                  </label>
                  {input.type === 'text' && (
                    <input
                      type="text"
                      placeholder={input.placeholder}
                      value={formData[input.name] || ''}
                      onChange={(e) => handleInputChange(input.name, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: '#ffffff',
                      }}
                    />
                  )}
                  {input.type === 'textarea' && (
                    <textarea
                      placeholder={input.placeholder}
                      value={formData[input.name] || ''}
                      onChange={(e) => handleInputChange(input.name, e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors resize-none"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: '#ffffff',
                      }}
                    />
                  )}
                  {input.type === 'select' && input.options && (
                    <select
                      value={formData[input.name] || ''}
                      onChange={(e) => handleInputChange(input.name, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: '#ffffff',
                      }}
                    >
                      <option value="">请选择</option>
                      {input.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
                  {input.type === 'image' && (
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(input.name, file);
                        }}
                        className="hidden"
                        id={`file-${input.name}`}
                      />
                      {formData[input.name] ? (
                        <div className="relative">
                          <img
                            src={formData[input.name]}
                            alt={input.name}
                            className="w-full h-[120px] object-cover rounded-lg"
                          />
                          <button
                            onClick={() => handleInputChange(input.name, '')}
                            className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center"
                            style={{ background: 'rgba(0,0,0,0.6)' }}
                          >
                            <X size={12} style={{ color: '#fff' }} />
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor={`file-${input.name}`}
                          className="flex flex-col items-center justify-center w-full h-[120px] rounded-lg cursor-pointer transition-colors hover:bg-[rgba(255,255,255,0.06)]"
                          style={{
                            border: '1px dashed rgba(255,255,255,0.15)',
                          }}
                        >
                          <ImageIcon size={20} style={{ color: '#8b8c8f' }} />
                          <span className="text-[11px] mt-1" style={{ color: '#8b8c8f' }}>
                            点击上传图片
                          </span>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-4 px-3 py-2 rounded-lg text-[12px]" style={{ background: 'rgba(248,113,113,0.1)', color: '#f87171' }}>
              {error}
            </div>
          )}

          {/* Result */}
          {resultImage && (
            <div className="mt-4">
              <h3 className="text-[13px] font-medium mb-2" style={{ color: '#ffffff' }}>
                生成结果
              </h3>
              <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                <img src={resultImage} alt="result" className="w-full" />
              </div>
              <div className="flex gap-2 mt-2">
                <a
                  href={resultImage}
                  download={`${skill.name}-result.png`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors hover:opacity-80"
                  style={{ background: 'rgba(0,200,212,0.1)', color: '#00c8d4' }}
                >
                  <Download size={12} />
                  下载
                </a>
                {onSendToCanvas && (
                  <button
                    onClick={() => onSendToCanvas(resultImage)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors hover:opacity-80"
                    style={{ background: 'rgba(0,200,212,0.15)', color: '#00c8d4' }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <path d="M3 9h18" />
                      <path d="M9 21V9" />
                    </svg>
                    发送到画布
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button
            onClick={onUninstall}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] transition-colors hover:opacity-80"
            style={{ color: '#f87171' }}
          >
            <Trash2 size={14} />
            卸载
          </button>
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-[13px] font-medium transition-colors hover:opacity-80 disabled:opacity-50"
            style={{ background: '#00c8d4', color: '#0F0F12' }}
          >
            {isRunning ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                执行中...
              </>
            ) : (
              <>
                <Play size={14} />
                运行技能
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
