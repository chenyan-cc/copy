'use client';

import { useState } from 'react';
import { X, Upload, Plus, Trash2 } from 'lucide-react';

type SkillInputType = 'text' | 'select' | 'image' | 'textarea';

type SkillInputDef = {
  name: string;
  type: SkillInputType;
  required: boolean;
  placeholder: string;
  options?: string[];
};

type SkillUploadModalProps = {
  onClose: () => void;
  onUpload: (skill: {
    id: string;
    name: string;
    version: string;
    description: string;
    icon: string;
    inputs: SkillInputDef[];
  }) => void;
};

export default function SkillUploadModal({ onClose, onUpload }: SkillUploadModalProps) {
  const [name, setName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [inputs, setInputs] = useState<SkillInputDef[]>([]);
  const [newInputName, setNewInputName] = useState('');
  const [newInputType, setNewInputType] = useState<SkillInputType>('text');
  const [newInputRequired, setNewInputRequired] = useState(false);
  const [newInputPlaceholder, setNewInputPlaceholder] = useState('');
  const [newInputOptions, setNewInputOptions] = useState('');

  const addInput = () => {
    if (!newInputName.trim()) return;
    setInputs((prev) => [
      ...prev,
      {
        name: newInputName.trim(),
        type: newInputType,
        required: newInputRequired,
        placeholder: newInputPlaceholder,
        options: newInputType === 'select' ? newInputOptions.split(',').map((o) => o.trim()).filter(Boolean) : undefined,
      },
    ]);
    setNewInputName('');
    setNewInputType('text');
    setNewInputRequired(false);
    setNewInputPlaceholder('');
    setNewInputOptions('');
  };

  const removeInput = (index: number) => {
    setInputs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const parsedInputs = inputs.map((input) => ({
      ...input,
      options: input.type === 'select' ? input.options : undefined,
    }));
    onUpload({
      id: `custom-${Date.now().toString(36)}`,
      name: name.trim(),
      version: version.trim() || '1.0.0',
      description: description.trim(),
      icon: icon.trim() || '📦',
      inputs: parsedInputs,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.6)' }}
      onClick={onClose}
    >
      <div
        className="w-[560px] max-h-[80vh] rounded-2xl overflow-hidden flex flex-col"
        style={{ background: '#1B1C21', border: '1px solid rgba(255,255,255,0.08)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h2 className="text-[16px] font-semibold" style={{ color: '#ffffff' }}>
            上传 Skill
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-[rgba(255,255,255,0.06)]"
          >
            <X size={16} style={{ color: '#8b8c8f' }} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] mb-1.5 block" style={{ color: '#b0b1b4' }}>
                技能名称 <span style={{ color: '#f87171' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="输入技能名称"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-[13px] outline-none"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: '#ffffff',
                }}
              />
            </div>
            <div>
              <label className="text-[12px] mb-1.5 block" style={{ color: '#b0b1b4' }}>
                版本号
              </label>
              <input
                type="text"
                placeholder="1.0.0"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-[13px] outline-none"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: '#ffffff',
                }}
              />
            </div>
          </div>

          <div>
            <label className="text-[12px] mb-1.5 block" style={{ color: '#b0b1b4' }}>
              描述
            </label>
            <textarea
              placeholder="描述这个技能的功能"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg text-[13px] outline-none resize-none"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#ffffff',
              }}
            />
          </div>

          <div>
            <label className="text-[12px] mb-1.5 block" style={{ color: '#b0b1b4' }}>
              图标（Emoji）
            </label>
            <input
              type="text"
              placeholder="输入一个 Emoji，如 "
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-[13px] outline-none"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#ffffff',
              }}
            />
          </div>

          {/* Input Definitions */}
          <div>
            <label className="text-[12px] mb-2 block font-medium" style={{ color: '#ffffff' }}>
              输入参数定义
            </label>

            {/* Existing inputs */}
            {inputs.length > 0 && (
              <div className="space-y-2 mb-3">
                {inputs.map((input, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                  >
                    <span className="text-[12px] flex-1" style={{ color: '#ffffff' }}>
                      {input.name}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: 'rgba(0,200,212,0.1)', color: '#00c8d4' }}>
                      {input.type}
                    </span>
                    {input.required && (
                      <span className="text-[10px]" style={{ color: '#f87171' }}>
                        必填
                      </span>
                    )}
                    <button
                      onClick={() => removeInput(index)}
                      className="w-6 h-6 rounded flex items-center justify-center hover:bg-[rgba(255,255,255,0.06)]"
                    >
                      <Trash2 size={12} style={{ color: '#8b8c8f' }} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add new input */}
            <div className="space-y-2 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="参数名称"
                  value={newInputName}
                  onChange={(e) => setNewInputName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-[12px] outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: '#ffffff',
                  }}
                />
                <select
                  value={newInputType}
                  onChange={(e) => setNewInputType(e.target.value as SkillInputType)}
                  className="w-full px-3 py-2 rounded-lg text-[12px] outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: '#ffffff',
                  }}
                >
                  <option value="text">文本</option>
                  <option value="textarea">多行文本</option>
                  <option value="select">下拉选择</option>
                  <option value="image">图片上传</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="占位提示（可选）"
                  value={newInputPlaceholder}
                  onChange={(e) => setNewInputPlaceholder(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-[12px] outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: '#ffffff',
                  }}
                />
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[12px]" style={{ color: '#b0b1b4' }}>
                    <input
                      type="checkbox"
                      checked={newInputRequired}
                      onChange={(e) => setNewInputRequired(e.target.checked)}
                      className="rounded"
                    />
                    必填
                  </label>
                  {newInputType === 'select' && (
                    <input
                      type="text"
                      placeholder="选项，用逗号分隔"
                      value={newInputOptions}
                      onChange={(e) => setNewInputOptions(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg text-[12px] outline-none"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: '#ffffff',
                      }}
                    />
                  )}
                </div>
              </div>
              <button
                onClick={addInput}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] transition-colors hover:opacity-80"
                style={{ background: 'rgba(0,200,212,0.1)', color: '#00c8d4' }}
              >
                <Plus size={12} />
                添加参数
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-[13px] transition-colors hover:opacity-80"
            style={{ color: '#b0b1b4' }}
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim()}
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-[13px] font-medium transition-colors hover:opacity-80 disabled:opacity-50"
            style={{ background: '#00c8d4', color: '#0F0F12' }}
          >
            <Upload size={14} />
            上传技能
          </button>
        </div>
      </div>
    </div>
  );
}
