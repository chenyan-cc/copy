'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

// Model options
const imageModels = [
  { key: '4.5', label: '图片 4.5', desc: '强化一致性、风格与图文响应' },
  { key: '4.1', label: '图片 4.1', desc: '更专业的创意、美学和一致性保持' },
  { key: '4.0', label: '图片 4.0', desc: '支持多参考图、系列组图生成', selected: true },
  { key: '3.1', label: '图片 3.1', desc: '丰富的美学多样性，画面更鲜明生动' },
  { key: '3.0', label: '图片 3.0', desc: '影视质感，文字更准，直出2k高清图' },
];

const resolutionOptions = [
  { key: '2k', label: '高清 2K', selected: true },
  { key: '1080p', label: '高清 1080P' },
  { key: '720p', label: '标清 720P' },
];

// Creation types with icons
const creationTypes = [
  { key: 'agent', label: 'Agent 模式', icon: '🤖', desc: '智能创作助手', selected: true },
  { key: 'image', label: '图片生成', icon: '🖼️', desc: 'AI 图片创作' },
  { key: 'video', label: '视频生成', icon: '🎬', desc: 'AI 视频创作' },
  { key: 'digital', label: '数字人', icon: '👤', desc: '数字人视频' },
  { key: 'voice', label: '配音生成', icon: '️', desc: 'AI 语音合成' },
  { key: 'motion', label: '动作模仿', icon: '💃', desc: '动作迁移生成' },
];

const aspectRatios = [
  { key: 'smart', label: '智能', icon: true },
  { key: '21:9', label: '21:9' },
  { key: '16:9', label: '16:9' },
  { key: '3:2', label: '3:2' },
  { key: '4:3', label: '4:3' },
  { key: '1:1', label: '1:1' },
  { key: '3:4', label: '3:4' },
  { key: '2:3', label: '2:3' },
  { key: '9:16', label: '9:16' },
];

const skills = [
  { name: '剧情短片', tag: '官方', desc: '帮你自动生成故事大纲、分镜脚本并产出短片' },
  { name: '电商套图', tag: '官方', desc: '生成风格统一的商品全套视觉素材，适用于各大电商平台' },
  { name: '海报设计', tag: '官方', desc: '生成更有创意的海报内容，擅长营销场景和节日热点' },
  { name: '品牌设计', tag: '官方', desc: '根据公司名称、业务与客群，生成品牌 Logo 与视觉方案' },
];

export interface GenerationComponentProps {
  onGenerate?: (value: string, options?: {
    mode: string;
    contentType: 'image' | 'video';
    ratio: string;
    model: string;
    resolution: string;
  }) => void;
  onUpload?: (files: FileList) => void;
  className?: string;
  variant?: 'full' | 'compact'; // full: 带标题的完整版, compact: 底部固定的简化版
  expanded?: boolean; // For compact variant: whether the input area is expanded
  onExpandedChange?: (expanded: boolean) => void; // Callback when compact expand/collapse
  placeholder?: string; // Custom placeholder text for the input
  showTitle?: boolean; // Whether to show the title "开启你的..." (default: true)
}

export default function GenerationComponent({ onGenerate, onUpload, className = '', variant = 'full', expanded, onExpandedChange, placeholder, showTitle = true }: GenerationComponentProps) {
  const [selectedMode, setSelectedMode] = useState('Agent 模式');
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [inputModeDropdownOpen, setInputModeDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const [skillsDropdownOpen, setSkillsDropdownOpen] = useState(false);
  const [atDropdownOpen, setAtDropdownOpen] = useState(false);
  const [autoMode, setAutoMode] = useState(true);
  const [selectedRatio, setSelectedRatio] = useState('smart');
  const [inputValue, setInputValue] = useState('');
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState('图片 4.0');
  const [resolutionDropdownOpen, setResolutionDropdownOpen] = useState(false);
  const [selectedResolution, setSelectedResolution] = useState('高清 2K');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef<HTMLDivElement>(null);
  const skillsRef = useRef<HTMLDivElement>(null);
  const atRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const resolutionRef = useRef<HTMLDivElement>(null);
  const inputModeRef = useRef<HTMLDivElement>(null);

  // State for tracking dropdown directions (for full version)
  const [inputModeDirection, setInputModeDirection] = useState<'up' | 'down'>('down');
  const [autoDirection, setAutoDirection] = useState<'up' | 'down'>('down');
  const [skillsDirection, setSkillsDirection] = useState<'up' | 'down'>('down');
  const [atDirection, setAtDirection] = useState<'up' | 'down'>('down');
  const [modelDirection, setModelDirection] = useState<'up' | 'down'>('down');
  const [resolutionDirection, setResolutionDirection] = useState<'up' | 'down'>('down');

  // Calculate dropdown direction based on available space
  const calculateDirection = useCallback((ref: React.RefObject<HTMLDivElement | null>, dropdownHeight = 200): 'up' | 'down' => {
    if (!ref.current) return 'up';
    const rect = ref.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    return spaceBelow < dropdownHeight ? 'up' : 'down';
  }, []);

  // For compact variant, use controlled expanded state
  const isCompactExpanded = variant === 'compact' ? (expanded ?? false) : false;

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modeRef.current && !modeRef.current.contains(event.target as Node)) {
        setModeDropdownOpen(false);
      }
      if (autoRef.current && !autoRef.current.contains(event.target as Node)) {
        setAutoDropdownOpen(false);
      }
      if (skillsRef.current && !skillsRef.current.contains(event.target as Node)) {
        setSkillsDropdownOpen(false);
      }
      if (atRef.current && !atRef.current.contains(event.target as Node)) {
        setAtDropdownOpen(false);
      }
      if (modelRef.current && !modelRef.current.contains(event.target as Node)) {
        setModelDropdownOpen(false);
      }
      if (resolutionRef.current && !resolutionRef.current.contains(event.target as Node)) {
        setResolutionDropdownOpen(false);
      }
      if (inputModeRef.current && !inputModeRef.current.contains(event.target as Node)) {
        setInputModeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      onUpload?.(files);
      Array.from(files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setUploadedImages(prev => [...prev, event.target!.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = () => {
    if (inputValue.trim()) {
      onGenerate?.(inputValue, {
        mode: selectedMode,
        contentType: 'image',
        ratio: selectedRatio,
        model: selectedModel,
        resolution: selectedResolution,
      });
      setInputValue('');
    }
  };

  const handleInputClick = () => {
    if (variant === 'compact') {
      onExpandedChange?.(true);
    }
  };

  const handleCollapse = () => {
    onExpandedChange?.(false);
  };

  // Toggle handlers that calculate optimal dropdown direction
  const toggleInputMode = () => {
    const dir = calculateDirection(inputModeRef, 300);
    setInputModeDirection(dir);
    setInputModeDropdownOpen(!inputModeDropdownOpen);
  };

  const toggleAuto = () => {
    const dir = calculateDirection(autoRef, 400);
    setAutoDirection(dir);
    setAutoDropdownOpen(!autoDropdownOpen);
  };

  const toggleSkills = () => {
    const dir = calculateDirection(skillsRef, 350);
    setSkillsDirection(dir);
    setSkillsDropdownOpen(!skillsDropdownOpen);
  };

  const toggleAt = () => {
    const dir = calculateDirection(atRef, 300);
    setAtDirection(dir);
    setAtDropdownOpen(!atDropdownOpen);
  };

  const toggleModel = () => {
    const dir = calculateDirection(modelRef, 350);
    setModelDirection(dir);
    setModelDropdownOpen(!modelDropdownOpen);
  };

  const toggleResolution = () => {
    const dir = calculateDirection(resolutionRef, 250);
    setResolutionDirection(dir);
    setResolutionDropdownOpen(!resolutionDropdownOpen);
  };

  // Compact version for bottom fixed bar
  if (variant === 'compact') {
    return (
      <>
        {/* Collapsed state - simple input bar */}
        {!isCompactExpanded && (
          <div className="w-[600px] h-[72px] bg-[#1B1C21] rounded-2xl flex items-center px-4 gap-3 cursor-pointer hover:bg-[#23242a] transition-colors" onClick={handleInputClick}>
            {/* Upload button */}
            <div className="w-[36px] h-[36px] rounded-lg bg-[#3a3c42] flex items-center justify-center flex-shrink-0 -rotate-[15deg]">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="rotate-[15deg]">
                <path d="M8 3v10M3 8h10" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            
            {/* Placeholder text */}
            <span className="text-[14px] text-[#6b6c70] flex-1 truncate">输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作</span>
            
            {/* Submit button */}
            <div className="w-[32px] h-[32px] rounded-full bg-[#3a3c42] flex items-center justify-center flex-shrink-0">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 12V4M4 7l4-4 4 4" stroke="#6b6c70" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        )}

        {/* Expanded state - full input area */}
        {isCompactExpanded && (
          <div className="w-full flex flex-col items-center">
            <div className="input-area w-[704px]">
              {/* Close button */}
              <div className="flex justify-end mb-2">
                <button onClick={handleCollapse} className="w-[28px] h-[28px] rounded-full flex items-center justify-center hover:bg-[rgba(255,255,255,0.06)] transition-colors">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              {/* Uploaded Images Preview */}
              {uploadedImages.length > 0 && (
                <div className="flex gap-2 mb-3 flex-wrap">
                  {uploadedImages.map((img, index) => (
                    <div key={index} className="relative w-[56px] h-[56px] rounded-lg overflow-hidden">
                      <img src={img} alt={`uploaded-${index}`} className="w-full h-full object-cover" />
                      <button
                        onClick={() => removeImage(index)}
                        className="absolute top-0.5 right-0.5 w-[16px] h-[16px] rounded-full bg-[rgba(0,0,0,0.6)] flex items-center justify-center"
                      >
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                          <path d="M1 1l6 6M7 1l-6 6" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload and Textarea Row */}
              <div className="flex items-start gap-4">
                {/* Upload Button */}
                <button
                  onClick={handleUploadClick}
                  className="w-[56px] h-[70px] rounded-xl bg-[#3a3c42] flex items-center justify-center flex-shrink-0 hover:bg-[#45474e] transition-all -rotate-[15deg] hover:rotate-0"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="rotate-[15deg]">
                    <path d="M10 4v12M4 10h12" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>

                {/* Textarea */}
                <textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={placeholder || '输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
                  className="flex-1 bg-transparent text-[14px] text-white placeholder:text-[#6b6c70] resize-none outline-none min-h-[40px] leading-[22px] mt-0.5"
                  rows={1}
                  autoFocus
                />
              </div>

              {/* Bottom Controls */}
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-1.5">
                  {/* Agent Mode Button */}
                  <div className="relative" ref={inputModeRef}>
                    <button
                      onClick={toggleInputMode}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M2 8h4l2-4 4 8 2-4h2" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="text-[13px] text-[#00c8d4]">Agent 模式</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${inputModeDropdownOpen ? 'rotate-180' : ''}`}>
                        <path d="M3 4.5l3 3 3-3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>

                    {/* Agent Mode Dropdown - smart direction */}
                    {inputModeDropdownOpen && (
                      <div className={`absolute left-0 w-[280px] bg-[rgba(26,27,30,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                        inputModeDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        {creationTypes.map((item) => (
                          <button
                            key={item.key}
                            onClick={() => {
                              setSelectedMode(item.label);
                              setInputModeDropdownOpen(false);
                            }}
                            className={`w-full px-4 py-3 flex items-center gap-3 transition-colors ${
                              item.selected
                                ? 'bg-[rgba(0,200,212,0.08)]'
                                : 'hover:bg-[rgba(255,255,255,0.04)]'
                            }`}
                          >
                            <div className="w-[36px] h-[36px] rounded-lg bg-[#2d2f34] flex items-center justify-center text-[18px]">
                              {item.icon}
                            </div>
                            <div className="flex-1 text-left">
                              <div className={`text-[14px] font-medium ${
                                item.selected ? 'text-[#00c8d4]' : 'text-white'
                              }`}>
                                {item.label}
                              </div>
                              <div className="text-[12px] text-[#8b8c8f] mt-0.5">{item.desc}</div>
                            </div>
                            {item.selected && (
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Custom Button */}
                  <div className="relative" ref={autoRef}>
                    <button
                      onClick={toggleAuto}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 4h10M3 8h6M3 12h8" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                      <span className="text-[13px] text-[#b0b1b4]">自定义</span>
                    </button>

                    {autoDropdownOpen && (
                      <div className={`absolute left-0 w-[440px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] z-50 ${
                        autoDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <div className="p-5">
                          <div className="flex items-center justify-between mb-5">
                            <span className="text-[16px] font-medium text-white">生成偏好</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] text-[#8b8c8f]">自动</span>
                              <button
                                onClick={() => setAutoMode(!autoMode)}
                                className={`w-[40px] h-[22px] rounded-full relative transition-colors ${autoMode ? 'bg-[#00c8d4]' : 'bg-[#3a3b3e]'}`}
                              >
                                <div className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white transition-all ${autoMode ? 'left-[21px]' : 'left-[3px]'}`} />
                              </button>
                            </div>
                          </div>

                          {/* Aspect Ratio */}
                          <div className="mb-6">
                            <span className="text-[13px] text-[#8b8c8f] mb-3 block">选择比例</span>
                            <div className="flex gap-2">
                              {aspectRatios.map((ratio) => (
                                <button
                                  key={ratio.key}
                                  onClick={() => setSelectedRatio(ratio.key)}
                                  className={`flex flex-col items-center justify-center w-[56px] h-[64px] rounded-xl transition-colors ${
                                    selectedRatio === ratio.key
                                      ? 'bg-[#2d2f34] border border-[#00c8d4]'
                                      : 'bg-transparent border border-transparent hover:bg-[rgba(255,255,255,0.04)]'
                                  }`}
                                >
                                  {ratio.icon ? (
                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                      <path d="M5 5l10 10M15 5L5 15" stroke={selectedRatio === ratio.key ? '#00c8d4' : '#8b8c8f'} strokeWidth="1.5" strokeLinecap="round" />
                                    </svg>
                                  ) : (
                                    <div className={`w-4 h-3 rounded-sm border ${selectedRatio === ratio.key ? 'border-[#00c8d4]' : 'border-[#8b8c8f]'}`} />
                                  )}
                                  <span className={`text-[10px] mt-1 ${selectedRatio === ratio.key ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>
                                    {ratio.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Other Settings */}
                          <div>
                            <span className="text-[13px] text-[#8b8c8f] mb-3 block">其他设置</span>
                            <div className="flex gap-3">
                              {/* Image Model Dropdown */}
                              <div className="relative flex-1" ref={modelRef}>
                                <button
                                  onClick={toggleModel}
                                  className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                                >
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" stroke="currentColor" strokeWidth="1" />
                                  </svg>
                                  {selectedModel}
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`}>
                                    <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                                  </svg>
                                </button>

                                {modelDropdownOpen && (
                                  <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                                    modelDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                                  }`}>
                                    <div className="py-2 max-h-[300px] overflow-y-auto">
                                      {imageModels.map((model) => (
                                        <button
                                          key={model.key}
                                          onClick={() => {
                                            setSelectedModel(model.label);
                                            setModelDropdownOpen(false);
                                          }}
                                          className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                            model.selected
                                              ? 'bg-[#2d2f34]'
                                              : 'hover:bg-[rgba(255,255,255,0.04)]'
                                          }`}
                                        >
                                          <div className="flex items-center gap-3">
                                            <div className="w-[36px] h-[36px] rounded-lg bg-[#35373c] flex items-center justify-center">
                                              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                                <path d="M9 2l7 7-7 7-7-7 7-7z" fill="#00c8d4" />
                                              </svg>
                                            </div>
                                            <div className="text-left">
                                              <div className="text-[14px] text-white font-medium">{model.label}</div>
                                              <div className="text-[12px] text-[#8b8c8f]">{model.desc}</div>
                                            </div>
                                          </div>
                                          {model.selected && (
                                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                              <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                          )}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Resolution Dropdown */}
                              <div className="relative flex-1" ref={resolutionRef}>
                                <button
                                  onClick={toggleResolution}
                                  className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                                >
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1" />
                                    <text x="8" y="11" textAnchor="middle" fontSize="7" fill="currentColor">2K</text>
                                  </svg>
                                  {selectedResolution}
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${resolutionDropdownOpen ? 'rotate-180' : ''}`}>
                                    <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                                  </svg>
                                </button>

                                {resolutionDropdownOpen && (
                                  <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                                    resolutionDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                                  }`}>
                                    <div className="p-3">
                                      <span className="text-[13px] text-[#8b8c8f]">选择清晰度</span>
                                    </div>
                                    <div className="py-1">
                                      {resolutionOptions.map((res) => (
                                        <button
                                          key={res.key}
                                          onClick={() => {
                                            setSelectedResolution(res.label);
                                            setResolutionDropdownOpen(false);
                                          }}
                                          className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                            res.selected
                                              ? 'bg-[#2d2f34]'
                                              : 'hover:bg-[rgba(255,255,255,0.04)]'
                                          }`}
                                        >
                                          <div className="flex items-center gap-3">
                                            <div className="w-[20px] h-[20px] rounded border border-[#8b8c8f] flex items-center justify-center">
                                              <span className="text-[8px] text-[#8b8c8f]">2K</span>
                                            </div>
                                            <span className="text-[14px] text-white">{res.label}</span>
                                          </div>
                                          {res.selected && (
                                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                              <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                          )}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Use Skills Button */}
                  <div className="relative" ref={skillsRef}>
                    <button
                      onClick={toggleSkills}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors relative"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M11.5 2.5l2 2-6 6-3 1 1-3 6-6z" stroke="#6b6c70" strokeWidth="1.2" />
                      </svg>
                      <span className="text-[13px] text-[#b0b1b4]">使用技能</span>
                      <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#00c8d4]" />
                    </button>

                    {skillsDropdownOpen && (
                      <div className={`absolute left-0 w-[360px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                        skillsDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <div className="p-4 border-b border-[rgba(255,255,255,0.06)]">
                          <div className="flex items-center gap-2">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <circle cx="7" cy="7" r="5" stroke="#8b8c8f" strokeWidth="1.2" />
                              <path d="M11 11l3 3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                            <input
                              type="text"
                              placeholder="搜索技能"
                              className="flex-1 bg-transparent text-[14px] text-white placeholder:text-[#8b8c8f] outline-none"
                            />
                          </div>
                        </div>
                        <div className="py-2">
                          {skills.map((skill, index) => (
                            <button
                              key={index}
                              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-[rgba(255,255,255,0.04)] transition-colors"
                            >
                              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0 mt-0.5">
                                <path d="M14.5 3.5l2 2-7.5 7.5L5 14l1-4 7.5-7.5z" stroke="#8b8c8f" strokeWidth="1.2" />
                              </svg>
                              <div className="flex-1 text-left">
                                <div className="flex items-center gap-2">
                                  <span className="text-[14px] text-white font-medium">{skill.name}</span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2d2f34] text-[#8b8c8f]">{skill.tag}</span>
                                </div>
                                <p className="text-[12px] text-[#8b8c8f] mt-1 leading-[18px]">{skill.desc}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* @ Button */}
                  <div className="relative" ref={atRef}>
                    <button
                      onClick={toggleAt}
                      className="w-[32px] h-[32px] rounded-full flex items-center justify-center hover:bg-[rgba(255,255,255,0.06)] transition-colors relative"
                    >
                      <span className="text-[15px] text-[#b0b1b4]">@</span>
                    </button>

                    {atDropdownOpen && (
                      <div className={`absolute left-0 w-[280px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                        atDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <div className="p-4">
                          <span className="text-[14px] text-[#8b8c8f]">可能@的内容</span>
                        </div>
                        <div className="flex flex-col items-center py-8 px-4">
                          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="mb-4">
                            <rect x="16" y="16" width="32" height="32" rx="8" stroke="url(#at-grad)" strokeWidth="2" />
                            <path d="M32 28v8M28 32h8" stroke="#8b8c8f" strokeWidth="2" strokeLinecap="round" />
                            <defs>
                              <linearGradient id="at-grad" x1="16" y1="16" x2="48" y2="48">
                                <stop stopColor="#00c8d4" />
                                <stop offset="1" stopColor="#0088aa" />
                              </linearGradient>
                            </defs>
                          </svg>
                          <span className="text-[15px] text-[#8b8c8f] mb-6">你还没有创建过主体</span>
                          <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2d2f34] text-white text-[14px] hover:bg-[#35373c] transition-colors">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                            创建主体
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  onClick={handleGenerate}
                  disabled={!inputValue.trim()}
                  className={`w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all ${
                    inputValue.trim()
                      ? 'bg-[#00c8d4] hover:bg-[#00b8c4]'
                      : 'bg-[#3a3c42]'
                  }`}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 12V4M4 7l4-4 4 4" stroke={inputValue.trim() ? 'white' : '#6b6c70'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
      </>
    );
  }

  // Full version with title
  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Hero Text */}
      {showTitle && (
      <div className="flex items-center gap-1 mt-[48px] mb-[24px] relative">
        <span className="text-[22px] font-medium text-white">开启你的</span>
        
        {/* Agent Mode Button (toggles dropdown) */}
        <div className="relative" ref={modeRef}>
          <button
            onClick={() => {
              setInputModeDropdownOpen(false);
              setModeDropdownOpen(!modeDropdownOpen);
            }}
            className="flex items-center gap-1 text-[22px] font-medium text-[#00c8d4] cursor-pointer"
          >
            {selectedMode}
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={`transition-transform ${modeDropdownOpen ? 'rotate-180' : ''}`}>
              <path d="M3 5l4 4 4-4" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          {/* Dropdown appears below title, overlaying content */}
          {modeDropdownOpen && (
            <div className="absolute top-full left-0 mt-3 w-[280px] bg-[rgba(26,27,30,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50">
              {creationTypes.map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    setSelectedMode(item.label);
                    setModeDropdownOpen(false);
                  }}
                  className={`w-full px-4 py-3 flex items-center gap-3 transition-colors ${
                    item.selected
                      ? 'bg-[rgba(0,200,212,0.08)]'
                      : 'hover:bg-[rgba(255,255,255,0.04)]'
                  }`}
                >
                  <div className="w-[36px] h-[36px] rounded-lg bg-[#2d2f34] flex items-center justify-center text-[18px]">
                    {item.icon}
                  </div>
                  <div className="flex-1 text-left">
                    <div className={`text-[14px] font-medium ${
                      item.selected ? 'text-[#00c8d4]' : 'text-white'
                    }`}>
                      {item.label}
                    </div>
                    <div className="text-[12px] text-[#8b8c8f] mt-0.5">{item.desc}</div>
                  </div>
                  {item.selected && (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="text-[22px] font-medium text-white">即刻造梦！</span>
      </div>
      )}

      {/* Input Area */}
      <div className="input-area">
        {/* Uploaded Images Preview */}
        {uploadedImages.length > 0 && (
          <div className="flex gap-2 mb-3 flex-wrap">
            {uploadedImages.map((img, index) => (
              <div key={index} className="relative w-[56px] h-[56px] rounded-lg overflow-hidden">
                <img src={img} alt={`uploaded-${index}`} className="w-full h-full object-cover" />
                <button
                  onClick={() => removeImage(index)}
                  className="absolute top-0.5 right-0.5 w-[16px] h-[16px] rounded-full bg-[rgba(0,0,0,0.6)] flex items-center justify-center"
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path d="M1 1l6 6M7 1l-6 6" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload and Textarea Row */}
        <div className="flex items-start gap-4">
          {/* Upload Button (rotated square) */}
          <button
            onClick={handleUploadClick}
            className="w-[56px] h-[70px] rounded-xl bg-[#3a3c42] flex items-center justify-center flex-shrink-0 hover:bg-[#45474e] transition-all -rotate-[15deg] hover:rotate-0"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="rotate-[15deg]">
              <path d="M10 4v12M4 10h12" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          {/* Textarea */}
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder || '输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
            className="flex-1 bg-transparent text-[14px] text-white placeholder:text-[#6b6c70] resize-none outline-none min-h-[40px] leading-[22px] mt-0.5"
            rows={1}
          />
        </div>

        {/* Bottom Controls */}
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            {/* Agent Mode Button */}
            <div className="relative" ref={inputModeRef}>
              <button
                onClick={toggleInputMode}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M2 8h4l2-4 4 8 2-4h2" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="text-[13px] text-[#00c8d4]">Agent 模式</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${inputModeDropdownOpen ? 'rotate-180' : ''}`}>
                  <path d="M3 4.5l3 3 3-3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>

              {/* Agent Mode Dropdown for input area - smart direction */}
              {inputModeDropdownOpen && (
                <div className={`absolute left-0 w-[280px] bg-[rgba(26,27,30,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                  inputModeDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  {creationTypes.map((item) => (
                    <button
                      key={item.key}
                      onClick={() => {
                        setSelectedMode(item.label);
                        setInputModeDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-3 flex items-center gap-3 transition-colors ${
                        item.selected
                          ? 'bg-[rgba(0,200,212,0.08)]'
                          : 'hover:bg-[rgba(255,255,255,0.04)]'
                      }`}
                    >
                      <div className="w-[36px] h-[36px] rounded-lg bg-[#2d2f34] flex items-center justify-center text-[18px]">
                        {item.icon}
                      </div>
                      <div className="flex-1 text-left">
                        <div className={`text-[14px] font-medium ${
                          item.selected ? 'text-[#00c8d4]' : 'text-white'
                        }`}>
                          {item.label}
                        </div>
                        <div className="text-[12px] text-[#8b8c8f] mt-0.5">{item.desc}</div>
                      </div>
                      {item.selected && (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Custom Button */}
            <div className="relative" ref={autoRef}>
              <button
                onClick={toggleAuto}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 4h10M3 8h6M3 12h8" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <span className="text-[13px] text-[#b0b1b4]">自定义</span>
              </button>

              {autoDropdownOpen && (
                <div className={`absolute left-0 w-[440px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] z-50 ${
                  autoDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  <div className="p-5">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                      <span className="text-[16px] font-medium text-white">生成偏好</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] text-[#8b8c8f]">自动</span>
                        <button
                          onClick={() => setAutoMode(!autoMode)}
                          className={`w-[40px] h-[22px] rounded-full relative transition-colors ${autoMode ? 'bg-[#00c8d4]' : 'bg-[#3a3b3e]'}`}
                        >
                          <div className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white transition-all ${autoMode ? 'left-[21px]' : 'left-[3px]'}`} />
                        </button>
                      </div>
                    </div>

                    {/* Aspect Ratio */}
                    <div className="mb-6">
                      <span className="text-[13px] text-[#8b8c8f] mb-3 block">选择比例</span>
                      <div className="flex gap-2">
                        {aspectRatios.map((ratio) => (
                          <button
                            key={ratio.key}
                            onClick={() => setSelectedRatio(ratio.key)}
                            className={`flex flex-col items-center justify-center w-[56px] h-[64px] rounded-xl transition-colors ${
                              selectedRatio === ratio.key
                                ? 'bg-[#2d2f34] border border-[#00c8d4]'
                                : 'bg-transparent border border-transparent hover:bg-[rgba(255,255,255,0.04)]'
                            }`}
                          >
                            {ratio.icon ? (
                              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                <path d="M5 5l10 10M15 5L5 15" stroke={selectedRatio === ratio.key ? '#00c8d4' : '#8b8c8f'} strokeWidth="1.5" strokeLinecap="round" />
                              </svg>
                            ) : (
                              <div className={`w-4 h-3 rounded-sm border ${selectedRatio === ratio.key ? 'border-[#00c8d4]' : 'border-[#8b8c8f]'}`} />
                            )}
                            <span className={`text-[10px] mt-1 ${selectedRatio === ratio.key ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>
                              {ratio.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Other Settings */}
                    <div>
                      <span className="text-[13px] text-[#8b8c8f] mb-3 block">其他设置</span>
                      <div className="flex gap-3">
                        {/* Image Model Dropdown */}
                        <div className="relative flex-1" ref={modelRef}>
                          <button
                            onClick={toggleModel}
                            className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" stroke="currentColor" strokeWidth="1" />
                            </svg>
                            {selectedModel}
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`}>
                              <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </button>

                          {modelDropdownOpen && (
                            <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                              modelDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                            }`}>
                              <div className="py-2 max-h-[300px] overflow-y-auto">
                                {imageModels.map((model) => (
                                  <button
                                    key={model.key}
                                    onClick={() => {
                                      setSelectedModel(model.label);
                                      setModelDropdownOpen(false);
                                    }}
                                    className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                      model.selected
                                        ? 'bg-[#2d2f34]'
                                        : 'hover:bg-[rgba(255,255,255,0.04)]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-[36px] h-[36px] rounded-lg bg-[#35373c] flex items-center justify-center">
                                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                          <path d="M9 2l7 7-7 7-7-7 7-7z" fill="#00c8d4" />
                                        </svg>
                                      </div>
                                      <div className="text-left">
                                        <div className="text-[14px] text-white font-medium">{model.label}</div>
                                        <div className="text-[12px] text-[#8b8c8f]">{model.desc}</div>
                                      </div>
                                    </div>
                                    {model.selected && (
                                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Resolution Dropdown */}
                        <div className="relative flex-1" ref={resolutionRef}>
                          <button
                            onClick={toggleResolution}
                            className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1" />
                              <text x="8" y="11" textAnchor="middle" fontSize="7" fill="currentColor">2K</text>
                            </svg>
                            {selectedResolution}
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${resolutionDropdownOpen ? 'rotate-180' : ''}`}>
                              <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </button>

                          {resolutionDropdownOpen && (
                            <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                              resolutionDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                            }`}>
                              <div className="p-3">
                                <span className="text-[13px] text-[#8b8c8f]">选择清晰度</span>
                              </div>
                              <div className="py-1">
                                {resolutionOptions.map((res) => (
                                  <button
                                    key={res.key}
                                    onClick={() => {
                                      setSelectedResolution(res.label);
                                      setResolutionDropdownOpen(false);
                                    }}
                                    className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                      res.selected
                                        ? 'bg-[#2d2f34]'
                                        : 'hover:bg-[rgba(255,255,255,0.04)]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-[20px] h-[20px] rounded border border-[#8b8c8f] flex items-center justify-center">
                                        <span className="text-[8px] text-[#8b8c8f]">2K</span>
                                      </div>
                                      <span className="text-[14px] text-white">{res.label}</span>
                                    </div>
                                    {res.selected && (
                                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Use Skills Button */}
            <div className="relative" ref={skillsRef}>
              <button
                onClick={toggleSkills}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors relative"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M11.5 2.5l2 2-6 6-3 1 1-3 6-6z" stroke="#6b6c70" strokeWidth="1.2" />
                </svg>
                <span className="text-[13px] text-[#b0b1b4]">使用技能</span>
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#00c8d4]" />
              </button>

              {skillsDropdownOpen && (
                <div className={`absolute left-0 w-[360px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                  skillsDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  {/* Search */}
                  <div className="p-4 border-b border-[rgba(255,255,255,0.06)]">
                    <div className="flex items-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <circle cx="7" cy="7" r="5" stroke="#8b8c8f" strokeWidth="1.2" />
                        <path d="M11 11l3 3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                      <input
                        type="text"
                        placeholder="搜索技能"
                        className="flex-1 bg-transparent text-[14px] text-white placeholder:text-[#8b8c8f] outline-none"
                      />
                    </div>
                  </div>

                  {/* Skills List */}
                  <div className="py-2">
                    {skills.map((skill, index) => (
                      <button
                        key={index}
                        className="w-full px-4 py-3 flex items-start gap-3 hover:bg-[rgba(255,255,255,0.04)] transition-colors"
                      >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="flex-shrink-0 mt-0.5">
                          <path d="M14.5 3.5l2 2-7.5 7.5L5 14l1-4 7.5-7.5z" stroke="#8b8c8f" strokeWidth="1.2" />
                        </svg>
                        <div className="flex-1 text-left">
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] text-white font-medium">{skill.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2d2f34] text-[#8b8c8f]">{skill.tag}</span>
                          </div>
                          <p className="text-[12px] text-[#8b8c8f] mt-1 leading-[18px]">{skill.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* @ Button */}
            <div className="relative" ref={atRef}>
              <button
                onClick={toggleAt}
                className="w-[32px] h-[32px] rounded-full flex items-center justify-center hover:bg-[rgba(255,255,255,0.06)] transition-colors relative"
              >
                <span className="text-[15px] text-[#b0b1b4]">@</span>
              </button>

              {atDropdownOpen && (
                <div className={`absolute left-0 w-[280px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                  atDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  <div className="p-4">
                    <span className="text-[14px] text-[#8b8c8f]">可能@的内容</span>
                  </div>
                  <div className="flex flex-col items-center py-8 px-4">
                    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="mb-4">
                      <rect x="16" y="16" width="32" height="32" rx="8" stroke="url(#at-grad)" strokeWidth="2" />
                      <path d="M32 28v8M28 32h8" stroke="#8b8c8f" strokeWidth="2" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="at-grad" x1="16" y1="16" x2="48" y2="48">
                          <stop stopColor="#00c8d4" />
                          <stop offset="1" stopColor="#0088aa" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <span className="text-[15px] text-[#8b8c8f] mb-6">你还没有创建过主体</span>
                    <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2d2f34] text-white text-[14px] hover:bg-[#35373c] transition-colors">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                      创建主体
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleGenerate}
            disabled={!inputValue.trim()}
            className={`w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all ${
              inputValue.trim()
                ? 'bg-[#00c8d4] hover:bg-[#00b8c4]'
                : 'bg-[#3a3c42]'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 12V4M4 7l4-4 4 4" stroke={inputValue.trim() ? 'white' : '#6b6c70'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
